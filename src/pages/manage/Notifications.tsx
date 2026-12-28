import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { api, useApi } from '../../lib/api';
import { ErrorState, Pagination } from '../../components/ui';
import { SubmitButton, useToast } from '../../components/feedback';
import { TFn, translate, useT } from '../../lib/i18n';
import { MIcon, initials } from './ManageLayout';
import { EmptyState, PageHeader, Panel } from './kit';
import { ApprovalsSkeleton, NotificationsSkeleton } from './skeletons';

/* ------------------------------------------------------------------ types */

export interface NotificationItem {
  id: string;
  type: 'REVIEW_REQUESTED' | 'APPROVED' | 'CHANGES_REQUESTED' | 'REQUEST_RECEIVED' | 'REQUEST_ASSIGNED' | 'REQUEST_UPDATED' | 'APPLICATION_RECEIVED' | 'CLASS_CHANGED';
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
  actor: { id: string; name: string } | null;
}

interface Summary {
  unread: number;
  latest: NotificationItem[];
  pendingReview: number;
  canReview: boolean;
}

export interface ApprovalItem {
  id: string;
  title: string;
  path: string;
  entity: string;
  kind: string;
  publishAt: string | null;
  submittedBy: string | null;
  submittedAt: string;
  mine: boolean;
  canReview: boolean;
}

/* ---------------------------------------------------------------- helpers */

const docLocale = () => ({ am: 'am-ET', om: 'om-ET' } as Record<string, string>)[document.documentElement.lang] ?? 'en-GB';

/** "5 min ago" style time. Pass `t` and `locale` from useT() when calling during render. */
export function timeAgo(value: string | Date, t: TFn = translate, locale: string = docLocale()) {
  const secs = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (secs < 45) return t('just now');
  const mins = Math.round(secs / 60);
  if (mins < 60) return t('{n} min ago', { n: mins });
  const hours = Math.round(mins / 60);
  if (hours < 24) return t('{n} h ago', { n: hours });
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? t('yesterday') : t('{n} days ago', { n: days });
  return new Date(value).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: days > 300 ? 'numeric' : undefined });
}

/*
 * Notification titles are written by the server in English (see apps/api/src/notifications). The fixed
 * patterns are recognised here and shown in the interface language; anything else is shown as stored.
 */
const THING = '(sermon|event|news post|ministry page|giving campaign|prayer request|contact message|volunteer offer|membership application|baptism registration|transfer application|application)';
const TITLE_PATTERNS: [RegExp, string, string[]][] = [
  [new RegExp(`^(.+) submitted a ${THING} for approval$`), '{name} submitted a {thing} for approval', ['name', 'thing']],
  [new RegExp(`^(.+) approved your ${THING}$`), '{name} approved your {thing}', ['name', 'thing']],
  [new RegExp(`^(.+) sent your ${THING} back for changes$`), '{name} sent your {thing} back for changes', ['name', 'thing']],
  [new RegExp(`^(.+) assigned you a ${THING}$`), '{name} assigned you a {thing}', ['name', 'thing']],
  [new RegExp(`^(.+) marked a ${THING} as (new|in progress|followed up|closed)$`), '{name} marked a {thing} as {status}', ['name', 'thing', 'status']],
  [new RegExp(`^New confidential ${THING}$`), 'New confidential {thing}', ['thing']],
  [new RegExp(`^New ${THING}$`), 'New {thing}', ['thing']],
  [/^(.+) made you the teacher of a class$/, '{name} made you the teacher of a class', ['name']],
  [/^Class times changed by (.+)$/, 'Class times changed by {name}', ['name']],
  [/^Class cancelled by (.+)$/, 'Class cancelled by {name}', ['name']],
  [/^Class moved by (.+)$/, 'Class moved by {name}', ['name']],
  [/^Room changed by (.+)$/, 'Room changed by {name}', ['name']],
  [/^Class back on by (.+)$/, 'Class back on by {name}', ['name']],
];
export function localizeTitle(title: string, t: TFn) {
  for (const [re, template, keys] of TITLE_PATTERNS) {
    const m = re.exec(title);
    if (!m) continue;
    const vars: Record<string, string> = {};
    keys.forEach((k, i) => { vars[k] = k === 'name' ? m[i + 1] : t(m[i + 1]); });
    return t(template, vars);
  }
  return title;
}

const TYPE_STYLE: Record<NotificationItem['type'], { icon: string; tone: string }> = {
  REVIEW_REQUESTED: { icon: 'inbox', tone: 'bg-amber-50 text-amber-700 ring-amber-200' },
  APPROVED: { icon: 'check', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  CHANGES_REQUESTED: { icon: 'reply', tone: 'bg-rose-50 text-rose-700 ring-rose-200' },
  REQUEST_RECEIVED: { icon: 'requests', tone: 'bg-sky-50 text-sky-700 ring-sky-200' },
  REQUEST_ASSIGNED: { icon: 'user', tone: 'bg-violet-50 text-violet-700 ring-violet-200' },
  REQUEST_UPDATED: { icon: 'check', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  APPLICATION_RECEIVED: { icon: 'applications', tone: 'bg-brand-50 text-brand-700 ring-brand-100' },
  CLASS_CHANGED: { icon: 'classes', tone: 'bg-amber-50 text-amber-700 ring-amber-200' },
};

/* ---------------------------------------------------------------- context */

const POLL_MS = 30_000;

interface NotificationsApi {
  summary: Summary | undefined;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const Ctx = createContext<NotificationsApi>({
  summary: undefined,
  refresh: async () => {},
  markRead: async () => {},
  markAllRead: async () => {},
});

export const useNotifications = () => useContext(Ctx);

/** Keeps the notification summary fresh: on load, every 30 s while visible, on focus and on navigation. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<Summary>();
  const location = useLocation();
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      setSummary(await api<Summary>('/manage/notifications/summary'));
    } catch {
      // Keep the last summary; the next poll tries again.
    } finally {
      inflight.current = false;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh, location.pathname]);

  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = window.setInterval(tick, POLL_MS);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh]);

  const markRead = useCallback(async (id: string) => {
    setSummary((s) => s && {
      ...s,
      unread: Math.max(0, s.unread - (s.latest.some((n) => n.id === id && !n.readAt) ? 1 : 0)),
      latest: s.latest.map((n) => (n.id === id && !n.readAt ? { ...n, readAt: new Date().toISOString() } : n)),
    });
    await api(`/manage/notifications/${id}/read`, { method: 'POST' }).catch(() => undefined);
  }, []);

  const markAllRead = useCallback(async () => {
    setSummary((s) => s && { ...s, unread: 0, latest: s.latest.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })) });
    await api('/manage/notifications/read-all', { method: 'POST' }).catch(() => undefined);
  }, []);

  return <Ctx.Provider value={{ summary, refresh, markRead, markAllRead }}>{children}</Ctx.Provider>;
}

/* ------------------------------------------------------------ list rows */

function NotificationRow({ n, onOpen, compact }: { n: NotificationItem; onOpen: (n: NotificationItem) => void; compact?: boolean }) {
  const { t, locale } = useT();
  const style = TYPE_STYLE[n.type];
  const unread = !n.readAt;
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={`group flex w-full items-start gap-3 rounded-lg text-left transition-colors ${compact ? 'px-3 py-2.5' : 'px-3 py-3 sm:px-4'} ${unread ? 'bg-brand-50/40 hover:bg-brand-50/70' : 'hover:bg-slate-50'}`}
    >
      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ${style.tone}`}>
        <MIcon name={style.icon} size={15} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm leading-snug break-words ${unread ? 'font-semibold text-ink-900' : 'font-medium text-slate-700'}`}>{localizeTitle(n.title, t)}</span>
        {n.body && <span className={`mt-0.5 block text-sm break-words text-slate-500 ${compact ? 'line-clamp-2' : ''}`}>{n.body}</span>}
        <span className="mt-1 block text-xs text-slate-400">{timeAgo(n.createdAt, t, locale)}</span>
      </span>
      {unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label={t('Unread')} />}
    </button>
  );
}

/* ------------------------------------------------------------------- bell */

export function NotificationBell() {
  const { t } = useT();
  const { summary, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const unread = summary?.unread ?? 0;

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openItem = (n: NotificationItem) => {
    void markRead(n.id);
    setOpen(false);
    if (n.link) navigate(n.link);
  };
  const pending = summary?.pendingReview ?? 0;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${open ? 'bg-slate-100 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-ink-900'}`}
        aria-label={unread ? t('Notifications, {n} unread', { n: unread }) : t('Notifications')}
        title={t('Notifications')}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <MIcon name="bell" size={17} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-brand-700 px-1 text-[0.625rem] font-bold text-white tabular-nums ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div role="dialog" aria-label={t('Notifications')} className="fixed inset-x-3 top-[4.75rem] z-50 overflow-hidden rounded-xl bg-white shadow-xl ring-1 shadow-ink-900/10 ring-slate-200 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[24rem]">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-ink-900">{t('Notifications')}</p>
              <p className="text-xs text-slate-500 tabular-nums">{!summary ? t('Checking…') : unread ? t('{n} unread', { n: unread }) : t('You’re all caught up')}</p>
            </div>
            {unread > 0 && (
              <button type="button" onClick={() => void markAllRead()} className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                {t('Mark all read')}
              </button>
            )}
          </div>

          {summary?.canReview && pending > 0 && (
            <Link to="/manage/approvals" className="flex items-center gap-3 border-b border-amber-100 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 hover:bg-amber-50">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700"><MIcon name="inbox" size={15} /></span>
              <span className="min-w-0 flex-1 tabular-nums">{t(pending === 1 ? '{n} item is waiting for approval' : '{n} items are waiting for approval', { n: pending })}</span>
              <MIcon name="right" size={15} />
            </Link>
          )}

          <div className="max-h-[26rem] overflow-y-auto p-1.5">
            {!summary ? (
              <p className="px-3 py-8 text-center text-sm text-slate-500">{t('Loading…')}</p>
            ) : summary.latest.length === 0 ? (
              <EmptyState icon="bell" compact title={t('No notifications yet')} text={t('You’ll hear here about approvals, and requests assigned to you.')} />
            ) : (
              <div className="space-y-0.5">{summary.latest.map((n) => <NotificationRow key={n.id} n={n} onOpen={openItem} compact />)}</div>
            )}
          </div>

          <Link to="/manage/approvals" className="block border-t border-slate-200 px-4 py-3 text-center text-sm font-semibold text-brand-700 hover:bg-slate-50">
            {summary?.canReview ? t('Open approvals') : t('See all notifications')}
          </Link>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------- approvals page */

function ApprovalCard({ item, onDone }: { item: ApprovalItem; onDone: () => void }) {
  const { t, locale } = useT();
  const toast = useToast();
  const [mode, setMode] = useState<'idle' | 'return'>('idle');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'approve' | 'return' | null>(null);

  async function decide(decision: 'approve' | 'return') {
    if (busy) return;
    setBusy(decision);
    try {
      await api(`/manage/${item.path}/${item.id}/review`, { method: 'POST', json: { decision, note: decision === 'return' ? note : undefined } });
      toast.success(decision === 'approve' ? t('Published: {title}', { title: item.title }) : t('Sent back: {title}', { title: item.title }));
      onDone();
    } catch (e) {
      toast.error(e, t('Could not update this item.'));
      setBusy(null);
    }
  }

  const scheduled = item.publishAt && new Date(item.publishAt) > new Date();
  const when = timeAgo(item.submittedAt, t, locale);

  return (
    <li className="card overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><MIcon name={item.path} size={18} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-slate-500/15 ring-inset"><span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />{t(item.kind)}</span>
            {scheduled && (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-sky-600/15 ring-inset"><span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                {t('Goes live {date}', { date: new Date(item.publishAt!).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) })}
              </span>
            )}
          </div>
          <Link to={`/manage/${item.path}/${item.id}`} className="mt-1 block truncate font-display text-base font-semibold text-ink-900 hover:text-brand-700">{item.title}</Link>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
            {item.submittedBy && (
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink-900 text-[0.5625rem] font-bold text-white">{initials(item.submittedBy)}</span>
            )}
            <span className="min-w-0 truncate">
              {item.mine ? t('You submitted this · {when}', { when }) : item.submittedBy ? t('Submitted by {name} · {when}', { name: item.submittedBy, when }) : t('Waiting for review · {when}', { when })}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Link to={`/manage/${item.path}/${item.id}`} className="btn-secondary !px-3.5 !py-2"><MIcon name="eye" size={15} /> {t('Review')}</Link>
          {item.canReview && mode === 'idle' && (
            <>
              <button type="button" className="btn !px-3.5 !py-2 text-slate-600 hover:bg-slate-100" disabled={!!busy} onClick={() => setMode('return')}>
                <MIcon name="reply" size={15} /> {t('Send back')}
              </button>
              <SubmitButton type="button" className="btn !px-3.5 !py-2 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700" pending={busy === 'approve'} pendingLabel={t('Publishing…')} disabled={!!busy} onClick={() => void decide('approve')}>
                <MIcon name="check" size={15} /> {scheduled ? t('Approve') : t('Approve & publish')}
              </SubmitButton>
            </>
          )}
        </div>
      </div>
      {mode === 'return' && (
        <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          <label className="label" htmlFor={`note-${item.id}`}>{t('What should be changed?')}</label>
          <textarea id={`note-${item.id}`} className="input min-h-[5.5rem]" maxLength={1000} autoFocus value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={t('e.g. Please add the event address and a feature image.')} />
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button type="button" className="btn !px-3.5 !py-2 text-slate-600 hover:bg-slate-100" disabled={!!busy} onClick={() => { setMode('idle'); setNote(''); }}>{t('Cancel')}</button>
            <SubmitButton type="button" className="btn-primary !px-3.5 !py-2" pending={busy === 'return'} pendingLabel={t('Sending…')} disabled={!!busy} onClick={() => void decide('return')}>
              <MIcon name="reply" size={15} /> {t('Send back to draft')}
            </SubmitButton>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {item.submittedBy ? t('It returns to draft and {name} is notified with your note.', { name: item.submittedBy }) : t('It returns to draft and the author is notified with your note.')}
          </p>
        </div>
      )}
    </li>
  );
}

function AllNotifications() {
  const { t } = useT();
  const [page, setPage] = useState(1);
  const { refresh, markRead, markAllRead, summary } = useNotifications();
  const { data, error, loading, reload } = useApi<{ items: NotificationItem[]; total: number; page: number; pageSize: number }>(`/manage/notifications?page=${page}&pageSize=15`);
  const navigate = useNavigate();

  const open = (n: NotificationItem) => {
    void markRead(n.id).then(refresh);
    if (n.link) navigate(n.link);
  };

  return (
    <Panel
      flush
      className="h-fit"
      title={t('Your notifications')}
      description={t('Approvals, new requests and requests assigned to you.')}
      action={!!summary?.unread && (
        <button type="button" className="rounded-md px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50" onClick={() => void markAllRead().then(reload)}>
          {t('Mark all read')}
        </button>
      )}
    >
      {loading && !data ? (
        <NotificationsSkeleton />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon="bell" compact title={t('Nothing here yet.')} />
      ) : (
        <div className="p-2">
          <div className="space-y-0.5">{data.items.map((n) => <NotificationRow key={n.id} n={n} onOpen={open} />)}</div>
          <div className="px-2 pt-3 pb-1"><Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} label={t('notifications')} compact /></div>
        </div>
      )}
    </Panel>
  );
}

export function ApprovalsPage() {
  const { t } = useT();
  const { data, error, loading, reload } = useApi<{ items: ApprovalItem[]; canReview: boolean }>('/manage/approvals');
  const { refresh } = useNotifications();
  const [done, setDone] = useState<string[]>([]);
  const items = (data?.items ?? []).filter((i) => !done.includes(i.id));
  const canReview = data?.canReview;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Approvals')}
        description={canReview === false
          ? t('What you’ve sent for approval. You’ll get a notification when an administrator publishes it or sends it back.')
          : t('Content your team has sent for approval. Publish it, or send it back with a note: the author is notified either way.')}
        badges={items.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 tabular-nums ring-1 ring-amber-600/20 ring-inset">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> {t('{n} waiting', { n: items.length })}
          </span>
        )}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0">
          {loading && !data ? (
            <ApprovalsSkeleton />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : items.length === 0 ? (
            <div className="card">
              <EmptyState
                icon="check"
                title={t('All caught up')}
                text={canReview === false ? t('Nothing of yours is waiting. Use “Submit for review” on a draft when it’s ready.') : t('Nothing is waiting for approval right now.')}
              />
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((i) => (
                <ApprovalCard key={`${i.path}-${i.id}`} item={i} onDone={() => { setDone((d) => [...d, i.id]); void refresh(); }} />
              ))}
            </ul>
          )}
        </div>
        <AllNotifications />
      </div>
    </div>
  );
}

/* ------------------------------------------------- banner in the editor */

/**
 * Shown on an item that is waiting for review: reviewers get Approve / Send back,
 * the author sees that it is with an administrator.
 */
export function ReviewBanner({ path, id, canPublish, onApprove, onReturn, busy }: {
  path: string;
  id: string;
  canPublish: boolean;
  onApprove: () => void;
  onReturn: (note: string) => Promise<void>;
  busy: string | null;
}) {
  const { t, locale } = useT();
  const { data } = useApi<{ items: ApprovalItem[] }>('/manage/approvals');
  const info = data?.items.find((i) => i.path === path && i.id === id);
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState('');

  const when = info ? timeAgo(info.submittedAt, t, locale) : '';
  const sentBy = !info ? null
    : info.mine ? t('You sent this for review {when}.', { when })
    : info.submittedBy ? t('{name} sent this for review {when}.', { name: info.submittedBy, when })
    : null;

  if (!canPublish) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-sky-200 bg-sky-50/70 p-4 text-sm text-sky-900">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700"><MIcon name="clock" size={16} /></span>
        <div className="min-w-0">
          <p className="font-semibold">{t('Waiting for approval')}</p>
          <p className="mt-0.5 text-sky-800/80">{sentBy ? `${sentBy} ` : ''}{t('An administrator will publish it or send it back, and you’ll get a notification.')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-amber-200 bg-amber-50/60">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700"><MIcon name="inbox" size={17} /></span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-amber-950">{t('This needs your approval')}</p>
          <p className="mt-0.5 text-amber-900/75">{sentBy ?? t('It was sent for review.')} {t('Check it below, then publish it or send it back.')}</p>
        </div>
        {!returning && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn !px-3.5 !py-2 bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50" disabled={!!busy} onClick={() => setReturning(true)}>
              <MIcon name="reply" size={15} /> {t('Send back')}
            </button>
            <SubmitButton type="button" className="btn !px-3.5 !py-2 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700" pending={busy === 'PUBLISHED'} pendingLabel={t('Publishing…')} disabled={!!busy} onClick={onApprove}>
              <MIcon name="check" size={15} /> {t('Approve & publish')}
            </SubmitButton>
          </div>
        )}
      </div>
      {returning && (
        <div className="border-t border-amber-200/70 bg-white p-4">
          <label className="label" htmlFor="review-note">{t('What should be changed?')}</label>
          <textarea id="review-note" className="input min-h-[5rem]" maxLength={1000} autoFocus value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={t('A short note for the author.')} />
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button type="button" className="btn !px-3.5 !py-2 text-slate-600 hover:bg-slate-100" disabled={!!busy} onClick={() => { setReturning(false); setNote(''); }}>{t('Cancel')}</button>
            <SubmitButton type="button" className="btn-primary !px-3.5 !py-2" pending={busy === 'return'} pendingLabel={t('Sending…')} disabled={!!busy}
              onClick={() => void onReturn(note).then(() => { setReturning(false); setNote(''); })}>
              <MIcon name="reply" size={15} /> {t('Send back to draft')}
            </SubmitButton>
          </div>
        </div>
      )}
    </div>
  );
}
