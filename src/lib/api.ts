import { useCallback, useEffect, useRef, useState } from 'react';
import { getLang, useI18n } from './i18n';

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '/api/v1';
// Optional: lets public pages call the backend directly while signed-in requests go through this site
// (managed hosting, see hosting/api-proxy.php). Public requests need no cookie.
const PUBLIC_BASE = (import.meta.env.VITE_PUBLIC_API_URL as string | undefined)?.replace(/\/$/, '') || BASE;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly issues: { path: string; message: string }[] = [],
  ) {
    super(message);
  }
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/* ------------------------------------------------------------------------------------------------
 * Response cache (stale-while-revalidate). Pages show the last data they loaded at once, including
 * after a reload, then refresh it in the background.
 *  - Public pages: localStorage (survives closing the browser).
 *  - Management pages: sessionStorage (cleared when the tab closes and on sign-out).
 *  - Personal data (requests, donations, users, audit, receipts): memory only, never written to disk.
 * Any successful write clears the whole cache so edits show immediately.
 * --------------------------------------------------------------------------------------------- */
// Bump the version when a response shape changes, so browsers drop copies in the old shape.
const CACHE_PREFIX = 'api-cache:v2:';
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const MEMORY_ONLY = [/^\/manage\/(requests|donations|audit|users)/, /^\/public\/giving\/receipt/];
const memory = new Map<string, unknown>();

function storageFor(path: string): Storage | null {
  if (typeof window === 'undefined' || MEMORY_ONLY.some((r) => r.test(path))) return null;
  try {
    if (path.startsWith('/public/')) return window.localStorage;
    if (path.startsWith('/manage/') || path === '/auth/me') return window.sessionStorage;
  } catch {
    // Storage can be unavailable (private mode, blocked cookies): fall back to memory.
  }
  return null;
}

export function readCache<T>(path: string): T | undefined {
  if (memory.has(path)) return memory.get(path) as T;
  const store = storageFor(path);
  try {
    const raw = store?.getItem(CACHE_PREFIX + path);
    if (!raw) return undefined;
    const { at, data } = JSON.parse(raw) as { at: number; data: T };
    if (Date.now() - at > MAX_AGE_MS) return undefined;
    memory.set(path, data);
    return data;
  } catch {
    return undefined;
  }
}

/** When each path was last fetched in this tab, so prefetching skips data that is already fresh. */
const fetchedAt = new Map<string, number>();

export function writeCache(path: string, data: unknown) {
  memory.set(path, data);
  fetchedAt.set(path, Date.now());
  try {
    storageFor(path)?.setItem(CACHE_PREFIX + path, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Quota exceeded or storage blocked: the memory copy is enough.
  }
}

// Remove copies saved by older versions of the site.
if (typeof window !== 'undefined') {
  for (const store of [() => window.localStorage, () => window.sessionStorage]) {
    try {
      const s = store();
      for (const k of Object.keys(s)) if (k.startsWith('api-cache:') && !k.startsWith(CACHE_PREFIX)) s.removeItem(k);
    } catch {
      // storage unavailable
    }
  }
}

/** Drop cached responses. With a prefix (e.g. '/manage/'), only matching paths. */
export function clearApiCache(prefix = '') {
  for (const k of [...memory.keys()]) if (k.startsWith(prefix)) memory.delete(k);
  for (const store of [window.localStorage, window.sessionStorage]) {
    try {
      for (const k of Object.keys(store)) if (k.startsWith(CACHE_PREFIX + prefix)) store.removeItem(k);
    } catch {
      // ignore
    }
  }
}

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
    credentials: 'include',
    ...rest,
    headers: {
      // Required by the API's CSRF protection for state-changing requests.
      'X-Requested-With': 'church-web',
      ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    throw new ApiError('Can’t reach the server. Check your internet connection and try again.', 0);
  }
  const type = res.headers.get('content-type') ?? '';
  const body = res.status === 204 ? undefined : type.includes('application/json') ? await res.json().catch(() => null) : await res.text();
  return readReply<T>(res.status, (rest.method ?? 'GET').toUpperCase(), body);
}

/** Shared end of every request: updates the cache, then returns the body or throws a readable ApiError. */
function readReply<T>(status: number, method: string, body: any): T {
  const ok = status >= 200 && status < 300;
  // A successful write may change anything shown elsewhere.
  if (ok && method !== 'GET' && method !== 'HEAD') clearApiCache();
  // Signed out (expired session): forget cached management data.
  if (status === 401) clearApiCache('/manage/');
  if (!ok) {
    const fromBody =
      typeof body === 'object' && body ? (Array.isArray(body.message) ? body.message.join(', ') : body.message) : undefined;
    const message =
      status === 429
        ? 'Too many attempts. Please wait a minute and try again.'
        : status >= 500 && !(status === 503 && fromBody)
          ? 'The server ran into a problem. Please try again in a moment.'
          : status === 413
            ? 'That file is too large.'
            : fromBody || (status === 403 ? 'You don’t have permission to do that.' : 'Something went wrong. Please try again.');
    throw new ApiError(message, status, body?.issues ?? []);
  }
  return body as T;
}

export interface UploadProgress {
  /** Bytes sent and in total (the file plus a few bytes of form data). */
  sent: number;
  total: number;
  /** Bytes per second over the last few seconds; 0 until it can be measured. */
  speed: number;
}

/** POST a form with a file, reporting progress. Uses XMLHttpRequest because fetch can't report what was sent. */
export function apiUpload<T>(path: string, form: FormData, onProgress: (p: UploadProgress) => void, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const samples = [{ at: performance.now(), sent: 0 }];
    xhr.upload.onprogress = (e) => {
      const at = performance.now();
      samples.push({ at, sent: e.loaded });
      while (samples.length > 2 && at - samples[1].at > 4000) samples.shift();
      const seconds = (at - samples[0].at) / 1000;
      onProgress({ sent: e.loaded, total: e.total, speed: seconds >= 0.3 ? (e.loaded - samples[0].sent) / seconds : 0 });
    };
    xhr.onload = () => {
      let body: unknown = xhr.responseText;
      if ((xhr.getResponseHeader('content-type') ?? '').includes('application/json')) {
        try { body = JSON.parse(xhr.responseText); } catch { body = null; }
      }
      try { resolve(readReply<T>(xhr.status, 'POST', body)); } catch (err) { reject(err); }
    };
    xhr.onerror = () => reject(new ApiError('Can’t reach the server. Check your internet connection and try again.', 0));
    xhr.onabort = () => reject(new DOMException('Cancelled', 'AbortError'));
    signal.addEventListener('abort', () => xhr.abort());
    xhr.open('POST', apiUrl(path));
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'church-web'); // CSRF protection, as in api()
    xhr.send(form);
  });
}

/** Website content is asked for in the visitor's language; texts without a translation come back as written. */
function inLanguage<P extends string | null | undefined>(path: P, lang: string): P {
  if (!path?.startsWith('/public/') || /^\/public\/(giving|submissions|applications)/.test(path)) return path;
  return `${path}${path.includes('?') ? '&' : '?'}lang=${lang}` as P;
}

const inflight = new Map<string, Promise<unknown>>();

/** GET with de-duplication: a page opening while the same data is being prefetched waits for that request. */
export function fetchShared<T>(path: string): Promise<T> {
  let p = inflight.get(path) as Promise<T> | undefined;
  if (!p) {
    p = api<T>(path)
      .then((r) => {
        writeCache(path, r);
        return r;
      })
      .finally(() => inflight.delete(path));
    inflight.set(path, p);
  }
  return p;
}

/**
 * Load data before it is needed (on hovering a link, or when the browser is idle), so the page shows at
 * once when opened. Skips data fetched in the last 30 seconds. Failures are ignored: the page retries.
 */
export function prefetch(source: string | null | undefined) {
  const path = inLanguage(source, getLang());
  if (!path || Date.now() - (fetchedAt.get(path) ?? 0) < 30_000) return;
  void fetchShared(path).catch(() => undefined);
}

export function apiUrl(path: string) {
  return `${path.startsWith('/public/') ? PUBLIC_BASE : BASE}${path}`;
}

export function qs(params: Record<string, string | number | boolean | undefined | null>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
}

/**
 * Data-fetching hook with stale-while-revalidate caching: shows cached data immediately (also
 * after a reload), refetches in the background, and ignores stale responses.
 * `loading` is true only when there is nothing to show yet; `refreshing` during background updates.
 */
/**
 * Keeps showing the last value while a new one loads (e.g. the previous page of a table while the next
 * page is fetched), instead of flashing back to a loading spinner.
 */
export function useLastDefined<T>(value: T | undefined): T | undefined {
  const ref = useRef(value);
  if (value !== undefined) ref.current = value;
  return value ?? ref.current;
}

export function useApi<T>(source: string | null) {
  const { lang } = useI18n();
  const path = inLanguage(source, lang);
  const [state, setState] = useState<{ path: string | null; data: T | undefined }>(() => ({ path, data: path ? readCache<T>(path) : undefined }));
  const [error, setError] = useState<ApiError | undefined>();
  const [loading, setLoading] = useState(!!path && state.data === undefined);
  const [refreshing, setRefreshing] = useState(false);
  const seq = useRef(0);

  // When the path changes, show that path's cached data straight away.
  if (state.path !== path) {
    const cached = path ? readCache<T>(path) : undefined;
    setState({ path, data: cached });
    setLoading(!!path && cached === undefined);
  }

  const load = useCallback(async () => {
    if (!path) return;
    const id = ++seq.current;
    const hasData = readCache<T>(path) !== undefined;
    setLoading(!hasData);
    setRefreshing(hasData);
    setError(undefined);
    try {
      const result = await fetchShared<T>(path);
      if (id === seq.current) setState({ path, data: result });
    } catch (e) {
      if (id === seq.current) setError(e instanceof ApiError ? e : new ApiError(String(e), 0));
    } finally {
      if (id === seq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [path]);

  useEffect(() => {
    void load();
  }, [load]);

  const setData = useCallback(
    (next: T | undefined | ((prev: T | undefined) => T | undefined)) =>
      setState((prev) => {
        const data = typeof next === 'function' ? (next as (p: T | undefined) => T | undefined)(prev.data) : next;
        if (prev.path && data !== undefined) writeCache(prev.path, data);
        return { path: prev.path, data };
      }),
    [],
  );

  const data = state.path === path ? state.data : undefined;
  // Keep showing cached data if a background refresh fails; report the error only when there is nothing to show.
  return { data, error: data !== undefined && error?.status !== 404 && error?.status !== 403 ? undefined : error, loading, refreshing, reload: load, setData };
}
