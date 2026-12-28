import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { MIcon } from './ManageLayout';
import { formatDateTime } from '../../lib/format';
import { useT } from '../../lib/i18n';

/** First column of a list: optional thumbnail, the linked title, and a muted line underneath. */
export function TitleCell({ to, title, sub, image, icon = 'file' }: { to?: string; title: ReactNode; sub?: ReactNode; image?: string | null; icon?: string }) {
  return (
    <div className="flex w-[15rem] items-center gap-3 sm:w-[22rem] xl:w-[26rem]">
      {image !== undefined && (
        image ? (
          <img src={image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-slate-900/5" />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><MIcon name={icon} size={18} /></span>
        )
      )}
      <div className="min-w-0">
        {to ? (
          <Link to={to} className="block truncate text-sm font-semibold text-ink-900 transition-colors hover:text-brand-700 group-hover/row:text-brand-700">{title}</Link>
        ) : (
          <span className="block truncate text-sm font-semibold text-ink-900">{title}</span>
        )}
        {sub && <span className="mt-0.5 block truncate text-xs text-slate-500" title={typeof sub === 'string' ? sub : undefined}>{sub}</span>}
      </div>
    </div>
  );
}

/** Round initials badge, colour picked from the name so the same person always gets the same colour. */
export function Avatar({ name, src, size = 'md' }: { name: string; src?: string | null; size?: 'sm' | 'md' }) {
  const tones = ['bg-brand-50 text-brand-700', 'bg-sky-50 text-sky-700', 'bg-emerald-50 text-emerald-700', 'bg-amber-50 text-amber-700', 'bg-violet-50 text-violet-700', 'bg-slate-100 text-slate-600'];
  const tone = tones[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length];
  const words = name.split(/\s+/).filter((w) => /^\p{L}/u.test(w));
  const initials = ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  const dim = size === 'sm' ? 'h-8 w-8 text-[0.6875rem]' : 'h-10 w-10 text-xs';
  if (src) return <img src={src} alt="" className={`${dim} shrink-0 rounded-full object-cover ring-2 ring-white`} />;
  if (!initials) return <span className={`${dim} flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400`} aria-hidden><MIcon name="user" size={size === 'sm' ? 14 : 16} /></span>;
  return <span className={`${dim} ${tone} flex shrink-0 items-center justify-center rounded-full font-display font-semibold`} aria-hidden>{initials}</span>;
}

export const PILL_TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  gold: 'bg-gold-400/15 text-amber-800 ring-amber-600/20',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/15',
};
export type PillTone = keyof typeof PILL_TONES;
/** Small status pill with a dot. */
export function Pill({ tone = 'slate', dot = true, children }: { tone?: keyof typeof PILL_TONES; dot?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${PILL_TONES[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

/** Muted text for empty cells. */
export const Dash = () => <span className="text-slate-300">—</span>;

/** Search box that updates as you type (after a short pause), not only on Enter. */
export function SearchBox({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string }) {
  const { t } = useT();
  const [text, setText] = useState(value);
  const first = useRef(true);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (text === value) return;
    const timer = setTimeout(() => onChange(text.trim()), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <div className="relative w-full sm:w-72">
      <MIcon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
      <input type="search" aria-label={label ?? t('Search')} value={text} placeholder={placeholder ?? t('Search…')} onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onChange(text.trim()); } }}
        className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-ink-900 transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10 focus:outline-none" />
    </div>
  );
}

/** Row of filter chips (e.g. statuses); the active one is filled. */
export function FilterChips<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: { value: V; label: string; count?: number }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-slate-100 p-0.5 [scrollbar-width:none]">
      {options.map((o) => (
        <button key={o.value || 'all'} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap transition-all ${value === o.value ? 'bg-white text-ink-900 shadow-sm ring-1 ring-slate-900/5' : 'text-slate-600 hover:text-ink-900'}`}>
          {o.label}
          {o.count !== undefined && <span className="rounded bg-slate-200/70 px-1.5 text-[0.6875rem] font-semibold text-slate-600 tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Soft grey tag for categories and similar labels. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex max-w-48 items-center truncate rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{children}</span>;
}

/** "3 hours ago" style time, with the full date on hover. */
export function RelativeTime({ value }: { value?: string | null }) {
  const { t, locale } = useT();
  if (!value) return <Dash />;
  const d = new Date(value);
  const secs = Math.round((Date.now() - d.getTime()) / 1000);
  const abs = Math.abs(secs);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [604800, 'day'], [2629800, 'week'], [31557600, 'month'], [Infinity, 'year']];
  const sizes: Record<string, number> = { second: 1, minute: 60, hour: 3600, day: 86400, week: 604800, month: 2629800, year: 31557600 };
  const unit = steps.find(([limit]) => abs < limit)![1];
  const text = abs < 45 ? t('just now') : rtf.format(-Math.round(secs / sizes[unit]), unit);
  return <time dateTime={value} title={formatDateTime(d)} className="whitespace-nowrap">{text}</time>;
}
