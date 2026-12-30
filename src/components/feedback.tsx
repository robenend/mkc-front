import { ButtonHTMLAttributes, createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useRouteError } from 'react-router';
import { ApiError } from '../lib/api';
import { TFn, translate, useT } from '../lib/i18n';

/* ------------------------------------------------------------------------------------------------
 * Feedback for user actions, used the same way everywhere:
 *  - <SubmitButton pending>  disables itself and shows a spinner while a request is running.
 *  - useSubmit()             runs a submit handler once at a time (extra clicks are ignored) and
 *                            keeps the error for an inline <FormAlert>.
 *  - useToast()              short confirmations and errors for actions outside a form
 *                            (delete, publish, upload…), shown in the corner of the screen.
 * --------------------------------------------------------------------------------------------- */

/**
 * Messages from the server (and from the browser's validation library) whose wording contains a value.
 * Each pattern maps to an English message with placeholders, which the locale files translate.
 */
const MESSAGE_PATTERNS: [RegExp, string, (m: RegExpMatchArray) => Record<string, string>][] = [
  [/^String must contain at most (\d+) character\(s\)$/, 'Must be at most {n} characters', (m) => ({ n: m[1] })],
  [/^String must contain at least (\d+) character\(s\)$/, 'Must be at least {n} characters', (m) => ({ n: m[1] })],
  [/^String must contain exactly (\d+) character\(s\)$/, 'Must be exactly {n} characters', (m) => ({ n: m[1] })],
  [/^Number must be greater than or equal to (-?[\d.]+)$/, 'Must be {n} or more', (m) => ({ n: m[1] })],
  [/^Number must be less than or equal to (-?[\d.]+)$/, 'Must be {n} or less', (m) => ({ n: m[1] })],
  [/^Number must be greater than (-?[\d.]+)$/, 'Must be more than {n}', (m) => ({ n: m[1] })],
  [/^Number must be less than (-?[\d.]+)$/, 'Must be less than {n}', (m) => ({ n: m[1] })],
  [/^Array must contain at most (\d+) element\(s\)$/, 'At most {n} items', (m) => ({ n: m[1] })],
  [/^Array must contain at least (\d+) element\(s\)$/, 'At least {n} items', (m) => ({ n: m[1] })],
  [/^Expected (\w+), received (\w+)$/, 'Invalid value', () => ({})],
  [/^Invalid enum value\..*$/, 'Choose one of the options', () => ({})],
  [/^(.+) is already registered with this phone number\. Search for them instead of adding them again\.$/,
    '{name} is already registered with this phone number. Search for them instead of adding them again.', (m) => ({ name: m[1] })],
  [/^(.+) already uses this number for Telegram\.$/, '{name} already uses this number for Telegram.', (m) => ({ name: m[1] })],
  [/^Add questions to the quiz “(.+)” first$/, 'Add questions to the quiz “{name}” first', (m) => ({ name: m[1] })],
];

/**
 * Translates a message for display: an exact entry in the locale files, a known pattern with a value in it,
 * or each part of a " · " / ", " joined list. Anything unknown is shown as it is.
 */
export function translateMessage(message: string, t: TFn = translate): string {
  const exact = t(message);
  if (exact !== message) return exact;
  for (const [re, key, vars] of MESSAGE_PATTERNS) {
    const m = message.match(re);
    if (m) return t(key, vars(m));
  }
  for (const sep of [' · ', ', ']) {
    if (message.includes(sep)) {
      const parts = message.split(sep);
      const out = parts.map((p) => translateMessage(p, t));
      if (out.some((p, i) => p !== parts[i])) return out.join(sep);
    }
  }
  return message;
}

/** Turns any thrown value into a sentence a person can act on, in the interface language. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof ApiError) {
    const issues = err.issues.map((i) => i.message).filter(Boolean);
    return issues.length ? issues.map((m) => translateMessage(m)).join(' · ') : translateMessage(err.message || fallback);
  }
  if (err instanceof Error && err.message) return translateMessage(err.message);
  return translateMessage(fallback);
}

/** Field-level messages from a validation error, keyed by field name. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {};
  return Object.fromEntries(err.issues.filter((i) => i.path).map((i) => [i.path.split('.')[0], i.message]));
}

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <span className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} aria-hidden />;
}

type SubmitButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean; pendingLabel?: ReactNode };

/** A button that shows a spinner and cannot be clicked again while its action is running. */
export function SubmitButton({ pending, pendingLabel, children, className = 'btn-primary', disabled, type = 'submit', ...rest }: SubmitButtonProps) {
  return (
    <button {...rest} type={type} className={`${className} gap-2`} disabled={disabled || pending} aria-busy={pending || undefined}>
      {pending && <Spinner />}
      {pending ? pendingLabel ?? children : children}
    </button>
  );
}

/** Inline error box for a form. Scrolls itself into view so the message is never missed. */
export function FormAlert({ error, onDismiss, className = '' }: { error?: string | null; onDismiss?: () => void; className?: string }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [error]);
  if (!error) return null;
  return (
    <div ref={ref} role="alert" className={`flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 ${className}`}>
      <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16.5h.01" />
      </svg>
      <p className="flex-1">{translateMessage(error, t)}</p>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="-m-1 rounded p-1 text-red-700 hover:bg-red-100" aria-label={t('Dismiss')}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      )}
    </div>
  );
}

/**
 * Runs an async action at most once at a time. While it runs `pending` is true and further calls are
 * ignored, so double clicks never send a form twice. Errors are kept in `error` (and returned as false).
 */
export function useSubmit() {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    setError(null);
    setFields({});
    try {
      await action();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      setFields(fieldErrors(err));
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }, []);
  return { run, pending, error, setError, fieldErrors: fields };
}

/* ---------------------------------------------- Toasts ---------------------------------------------- */

type Toast = { id: number; kind: 'success' | 'error' | 'info'; message: string };
type ToastApi = { success: (m: string) => void; error: (e: unknown, fallback?: string) => void; info: (m: string) => void };

const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t: tr } = useT();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (kind: Toast['kind'], message: string) => {
      const id = next.current++;
      setToasts((t) => [...t.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismiss(id), kind === 'error' ? 8000 : 4000);
    },
    [dismiss],
  );
  const api = useRef<ToastApi>({
    success: (m) => push('success', m),
    error: (e, fallback) => push('error', typeof e === 'string' ? e : errorMessage(e, fallback)),
    info: (m) => push('info', m),
  });
  api.current.success = (m) => push('success', m);
  api.current.error = (e, fallback) => push('error', typeof e === 'string' ? e : errorMessage(e, fallback));
  api.current.info = (m) => push('info', m);

  return (
    <ToastContext.Provider value={api.current}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[var(--toast-bottom,0px)] z-[100] flex flex-col items-center gap-2 p-4 sm:items-end" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className={`menu-pop pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-white p-4 text-sm shadow-xl shadow-ink-900/10 ${
              t.kind === 'error' ? 'border-red-200' : t.kind === 'success' ? 'border-emerald-200' : 'border-slate-200'
            }`}
          >
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${t.kind === 'error' ? 'bg-red-600' : t.kind === 'success' ? 'bg-emerald-600' : 'bg-ink-700'}`} aria-hidden>
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                {t.kind === 'error' ? <path d="M12 7v6M12 17h.01" /> : t.kind === 'success' ? <path d="m5 12 5 5 9-10" /> : <path d="M12 11v6M12 7h.01" />}
              </svg>
            </span>
            <p className="flex-1 text-slate-800">{translateMessage(t.message, tr)}</p>
            <button type="button" onClick={() => dismiss(t.id)} className="-m-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={tr('Dismiss')}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

/**
 * For buttons outside a form (delete, publish, mark as done…): runs the action once at a time,
 * shows a success toast if given one, and an error toast on failure.
 */
export function useAction() {
  const toast = useToast();
  const busy = useRef(false);
  const [pending, setPending] = useState<string | null>(null);
  const run = useCallback(
    async (key: string, action: () => Promise<unknown>, success?: string): Promise<boolean> => {
      if (busy.current) return false;
      busy.current = true;
      setPending(key);
      try {
        await action();
        if (success) toast.success(success);
        return true;
      } catch (err) {
        toast.error(err);
        return false;
      } finally {
        busy.current = false;
        setPending(null);
      }
    },
    [toast],
  );
  return { run, pending };
}

/** Shown by the router when a page crashes, instead of React Router's raw error screen. */
export function RouteError() {
  const { t } = useT();
  const err = useRouteError();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { console.error(err); }, [err]);
  const chunkFailed = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String((err as Error)?.message ?? err));
  return (
    <div role="alert" className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5M12 16.5h.01" /></svg>
        </span>
        <h1 className="mt-5 font-display text-xl font-semibold text-ink-900">{t('This page couldn’t be shown')}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {chunkFailed ? t('The website was just updated. Reload to get the latest version.') : t('Something went wrong while showing this page. Trying again usually fixes it. If it keeps happening, please let us know.')}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {chunkFailed ? (
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>{t('Reload page')}</button>
          ) : (
            // Shows this page again without reloading the whole site (the menu and header stay as they are).
            <button type="button" className="btn-primary" onClick={() => navigate(`${location.pathname}${location.search}`, { replace: true, state: { retry: Date.now() } })}>{t('Try again')}</button>
          )}
          <Link to={location.pathname.startsWith('/manage') ? '/manage/dashboard' : '/'} className="btn-secondary">
            {location.pathname.startsWith('/manage') ? t('Go to dashboard') : t('Go to home page')}
          </Link>
        </div>
      </div>
    </div>
  );
}
