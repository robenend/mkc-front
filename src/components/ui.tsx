import { Fragment, ReactNode, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ApiError } from '../lib/api';
import { useI18n, useT } from '../lib/i18n';
import { translateMessage } from './feedback';

/** Content placeholder while a page or panel loads: the outline of a title and a list, gently shimmering. */
export function Loading({ label, rows = 6 }: { label?: string; rows?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite" className="w-full">
      <span className="sr-only">{label ?? t('loading')}</span>
      <div aria-hidden>
        <div className="skeleton h-8 w-56 max-w-[70%] rounded-lg" />
        <div className="skeleton mt-3 h-4 w-80 max-w-full rounded" />
        <div className="mt-8">
          <div className="flex gap-3 pb-4">
            <div className="skeleton h-9 w-72 max-w-full rounded-lg" />
            <div className="skeleton hidden h-9 w-64 rounded-lg sm:block" />
          </div>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {Array.from({ length: rows }, (_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="skeleton h-10 w-10 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="skeleton h-3.5 rounded" style={{ width: `${40 + ((i * 23) % 35)}%` }} />
                  <div className="skeleton h-3 rounded" style={{ width: `${20 + ((i * 13) % 20)}%` }} />
                </div>
                <div className="skeleton hidden h-6 w-20 rounded-md sm:block" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error?: Error; onRetry?: () => void }) {
  const { t } = useI18n();
  const { t: tr } = useT();
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-900">
      <p className="font-semibold">{notFound ? tr('Page not found') : t('errorTitle')}</p>
      <p className="mt-1 text-sm">{notFound ? tr('It may have been moved or is no longer available.') : error?.message && translateMessage(error.message, tr)}</p>
      {onRetry && !notFound && (
        <button className="btn-secondary mt-4" onClick={onRetry}>
          {t('tryAgain')}
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-[2rem] border border-dashed border-slate-300 bg-slate-50/60 px-8 py-14 text-center text-lg text-slate-600">{children}</div>;
}


/** Renders plain text as paragraphs. Content is never injected as HTML. */
export function Prose({ text, className = '' }: { text?: string | null; className?: string }) {
  if (!text) return null;
  return (
    <div className={`space-y-4 leading-relaxed text-stone-800 ${className}`}>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
    </div>
  );
}

export function Img({ src, alt, className = '', eager }: { src?: string | null; alt?: string | null; className?: string; eager?: boolean }) {
  if (!src) return null;
  return <img src={src} alt={alt ?? ''} loading={eager ? 'eager' : 'lazy'} decoding="async" className={className} />;
}

/** Fills `{name}` slots in a translated sentence with React nodes (e.g. bold numbers). */
export function fill(text: string, nodes: Record<string, ReactNode>) {
  return text.split(/(\{\w+\})/).map((part, i) => {
    const key = part.match(/^\{(\w+)\}$/)?.[1];
    return <Fragment key={i}>{key && key in nodes ? nodes[key] : part}</Fragment>;
  });
}

/** Page numbers to show: always the first and last, the current page and its neighbours, with gaps as "…". */
function pageList(page: number, pages: number): (number | '…')[] {
  const out: (number | '…')[] = [];
  const near = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  if (page <= 3) [2, 3, 4].forEach((n) => n < pages && near.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => n > 1 && near.add(n));
  let prev = 0;
  for (const n of [...near].sort((a, b) => a - b)) {
    if (n - prev === 2) out.push(prev + 1);
    else if (n - prev > 2) out.push('…');
    out.push(n);
    prev = n;
  }
  return out;
}

/** The page number from ?page= in the address, and a setter that keeps the other parameters. */
export function usePageParam(): [number, (p: number) => void] {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Number(params.get('page')) || 1);
  const set = (p: number) => {
    const next = new URLSearchParams(params);
    if (p <= 1) next.delete('page');
    else next.set('page', String(p));
    setParams(next);
  };
  return [page, set];
}

/** Numbered pager: "Showing 13–24 of 40", previous/next and page numbers. Scrolls back to the top of the list. */
/** `compact`: for the footer of a data table (no top margin or rule, smaller buttons, and it doesn't scroll the page). */
export function Pagination({ page, pageSize, total, onPage, label = 'results', compact = false }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; label?: string; compact?: boolean }) {
  const { t, locale } = useT();
  const ref = useRef<HTMLElement>(null);
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const go = (p: number) => {
    if (p < 1 || p > pages || p === page) return;
    onPage(p);
    if (compact) return;
    // Back to the top of the page so the new results are in view.
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const arrow = (dir: 'prev' | 'next') => (
    <button type="button" onClick={() => go(dir === 'prev' ? page - 1 : page + 1)} disabled={dir === 'prev' ? page <= 1 : page >= pages}
      className={`inline-flex items-center gap-1.5 border font-semibold transition disabled:pointer-events-none disabled:opacity-40 ${compact ? 'h-8 rounded-lg border-[#b9c6d8] bg-[#e6ecf4] px-2.5 text-xs text-ink-900 hover:border-[#93a5bd] hover:bg-[#d6dfeb]' : 'h-10 rounded-full border-slate-200 bg-white px-4 text-slate-700 text-sm hover:border-brand-700 hover:text-brand-700'}`}
      aria-label={dir === 'prev' ? t('Previous page') : t('Next page')}>
      {dir === 'prev' && <span aria-hidden>←</span>}
      <span className="hidden sm:inline">{dir === 'prev' ? t('Previous') : t('Next')}</span>
      {dir === 'next' && <span aria-hidden>→</span>}
    </button>
  );
  return (
    <nav ref={ref} aria-label={t('Pagination')} className={`flex flex-col items-center justify-between gap-4 sm:flex-row ${compact ? '' : 'mt-10 border-t border-slate-200 pt-6'}`}>
      <p className={`text-slate-500 tabular-nums ${compact ? 'text-xs' : 'text-sm'}`}>
        {fill(t('Showing {range} of {total} {label}'), {
          range: <span className="font-semibold text-slate-800">{from.toLocaleString(locale)}–{to.toLocaleString(locale)}</span>,
          total: <span className="font-semibold text-slate-800">{total.toLocaleString(locale)}</span>,
          label: t(label),
        })}
      </p>
      <div className={`flex items-center ${compact ? 'gap-1' : 'gap-2'}`}>
        {arrow('prev')}
        <ul className="flex items-center gap-1">
          {pageList(page, pages).map((n, i) =>
            n === '…' ? (
              <li key={`gap-${i}`} className="w-8 text-center text-slate-400" aria-hidden>…</li>
            ) : (
              <li key={n}>
                <button type="button" onClick={() => go(n)} aria-current={n === page ? 'page' : undefined} aria-label={t('Page {n}', { n })}
                  className={`font-semibold tabular-nums transition ${compact ? `h-8 min-w-8 rounded-lg px-2 text-xs ${n === page ? 'bg-ink-900 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink-900'}` : `h-10 min-w-10 rounded-full px-3 text-sm ${n === page ? 'bg-brand-700 text-white shadow-sm shadow-brand-700/30' : 'text-slate-700 hover:bg-slate-100'}`}`}>
                  {n}
                </button>
              </li>
            ),
          )}
        </ul>
        {arrow('next')}
      </div>
    </nav>
  );
}

export function SectionHeading({ title, to, linkLabel }: { title: string; to?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="section-title">{title}</h2>
      {to && (
        <Link to={to} className="link shrink-0 text-sm">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const { t } = useT();
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-stone-200"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label}
      >
        <div className="h-full rounded-full bg-brand-700" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-stone-600 tabular-nums">{t('{pct}% of goal', { pct })}</p>
    </div>
  );
}

/** OpenStreetMap embed built from coordinates (no arbitrary iframe URLs). */
export function MapEmbed({ lat, lng, title }: { lat?: number | null; lng?: number | null; title: string }) {
  const { t } = useT();
  if (lat === null || lat === undefined || lng === null || lng === undefined) return null;
  const d = 0.01;
  const bbox = [lng - d, lat - d, lng + d, lat + d].join(',');
  return (
    <div className="overflow-hidden rounded-lg border border-stone-200">
      <iframe
        title={title}
        loading="lazy"
        className="h-72 w-full"
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`}
      />
      <a className="link block px-3 py-2 text-sm" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`} target="_blank" rel="noreferrer">
        {t('Open larger map')}
      </a>
    </div>
  );
}
