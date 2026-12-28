import { ReactNode } from 'react';
import { Link } from 'react-router';
import { useT } from '../../lib/i18n';
import { BackButton, MIcon, usePageTitle } from './ManageLayout';

/**
 * Building blocks for management pages, so every page has the same structure:
 *
 *   <PageHeader title=… description=… actions=… />   one per page, at the top
 *   <StatRow><StatCard …/>…</StatRow>                 optional summary figures, in one divided strip
 *   <Panel title=…>…</Panel>                         white surfaces holding content
 *   <EmptyState …/>                                  when a list or panel has nothing yet
 *
 * Text passed in is shown as given: translate it with t() before passing it.
 */

/** Page title row: back arrow (inner pages, via `back`), title with badges, description, and actions on the right. */
export function PageHeader({ title, description, back, badges, actions, children }: {
  title: ReactNode;
  description?: ReactNode;
  back?: { to: string; label: string };
  badges?: ReactNode;
  actions?: ReactNode;
  /** Tabs or filters that belong to the header, shown under it. */
  children?: ReactNode;
}) {
  // On inner pages the top bar's breadcrumb ends with this title.
  usePageTitle(back && typeof title === 'string' ? title : undefined);
  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-3">
            {back && <span className="mt-0.5"><BackButton to={back.to} label={back.label} /></span>}
            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                <h1 className="min-w-0 break-words">{title}</h1>
                {badges}
              </div>
              {description && <p className="mt-1.5 max-w-3xl text-sm text-slate-500">{description}</p>}
            </div>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:mt-0.5">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

/** A white surface with an optional header row. Use `flush` when the content brings its own padding (lists, tables). */
export function Panel({ title, description, action, children, flush = false, className = '' }: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode | { to: string; label: string };
  children: ReactNode;
  flush?: boolean;
  className?: string;
}) {
  const actionNode = action && typeof action === 'object' && 'to' in action
    ? <Link to={action.to} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-brand-700">{action.label} <MIcon name="arrow" size={13} /></Link>
    : action;
  return (
    <section className={`card flex min-w-0 flex-col ${className}`}>
      {(title || actionNode) && (
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-semibold text-ink-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          </div>
          {actionNode && <div className="shrink-0">{actionNode}</div>}
        </div>
      )}
      <div className={flush ? 'min-w-0 flex-1' : `min-w-0 flex-1 p-5 ${title || actionNode ? 'pt-1' : ''}`}>{children}</div>
    </section>
  );
}

/** Summary figures side by side in one outlined strip, divided by thin lines. */
export function StatRow({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">{children}</div>;
}

/** One summary figure, inside a StatRow. Links when `to` is given. */
export function StatCard({ label, value, hint, icon, to }: { label: ReactNode; value: ReactNode; hint?: ReactNode; icon: string; to?: string }) {
  const body = (
    <>
      <p className="flex items-center gap-2 text-sm text-slate-600"><MIcon name={icon} size={15} className="text-slate-400" /> <span className="truncate">{label}</span></p>
      <p className="mt-3 font-display text-[2rem] leading-none font-semibold tracking-[-0.03em] text-ink-900 tabular-nums">{value}</p>
      {hint && <p className="mt-2.5 text-[0.8125rem] text-slate-500">{hint}</p>}
    </>
  );
  const cls = 'block min-w-0 bg-white p-4 sm:p-5';
  return to ? <Link to={to} className={`${cls} transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2`}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Placeholder for a list or panel with nothing in it. */
export function EmptyState({ icon = 'inbox', title, text, action, compact = false }: { icon?: string; title: ReactNode; text?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'py-6' : 'py-12'}`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><MIcon name={icon} size={20} /></span>
      <p className="mt-3 text-sm font-semibold text-ink-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Underlined tabs for detail pages. Selection is controlled by the caller. */
export function Tabs<V extends string>({ value, onChange, items, label }: { value: V; onChange: (v: V) => void; items: { value: V; label: ReactNode; count?: number; icon?: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
      {items.map((i) => {
        const on = i.value === value;
        return (
          <button key={i.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(i.value)}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 pt-1 pb-3 text-sm font-medium transition-colors ${on ? 'border-brand-700 text-ink-900' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-ink-900'}`}>
            {i.icon && <MIcon name={i.icon} size={15} />}
            {i.label}
            {i.count !== undefined && <span className={`rounded-full px-1.5 py-px text-[0.6875rem] font-semibold tabular-nums ${on ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'}`}>{i.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Label / value pairs, e.g. contact details on a record. */
export function DetailList({ items }: { items: { label: ReactNode; value: ReactNode }[] }) {
  const { t } = useT();
  return (
    <dl className="divide-y divide-slate-100">
      {items.map((i, n) => (
        <div key={n} className="grid gap-1 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-sm text-slate-500">{i.label}</dt>
          <dd className="min-w-0 text-sm break-words text-ink-900">{i.value ?? <span className="text-slate-300">{t('Not set')}</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
