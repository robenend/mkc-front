import { churchLocal, ethiopianClock, ethiopianDayMonth, isChurchToday, toChurchInput } from '../../lib/churchTime';
import { ReactNode } from 'react';
import { Link } from 'react-router';
import { ErrorState } from '../../components/ui';
import { useApi } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { clock12, formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { TFn, useT } from '../../lib/i18n';
import { initials, MIcon } from './ManageLayout';
import { STATUS_LABELS } from './ResourceManager';
import { DataTable, TableCol } from '../../components/DataTable';
import { Pill } from './cells';
import { EmptyState, PageHeader, Panel, StatCard, StatRow } from './kit';
import { DashboardSkeleton } from './skeletons';

const canManageAll = (role?: string) => role === 'SUPER_ADMIN' || role === 'NATIONAL_ADMIN' || role === 'BRANCH_ADMIN';

type Counts = Record<string, number> | null;
type BranchRow = DashboardData['branches'][number];

interface DashboardData {
  sermons: Counts; events: Counts; news: Counts; staff: number | null; ministries: number | null; users: number | null;
  upcoming: { id: string; title: string; startsAt: string; status: string; branch?: { name: string } | null }[] | null;
  campaigns: { id: string; title: string; goalAmount: string | null; currency: string; endsAt: string | null; raised: number }[] | null;
  requests: { open: Record<string, number>; recent: { id: string; type: string; name: string | null; subject: string | null; status: string; restricted: boolean; createdAt: string }[] } | null;
  donations: { last30Days: { currency: string; amount: number; count: number }[]; pending: number } | null;
  branches: { id: string; name: string; slug: string; enabled: boolean; updatedAt: string; _count: { sermons: number; events: number; news: number; users: number } }[];
  recentActivity: { id: string; action: string; entity: string; summary: string | null; createdAt: string; user: { name: string } | null }[] | null;
  classes: {
    active: number;
    sessions: { id: string; startsAt: string; endsAt: string | null; status: string; location: string | null; class: { id: string; name: string; location: string | null; teacher: { name: string }; course?: { ethiopianTime: boolean }; _count: { members: number } } }[];
  } | null;
  people: { byStage: Record<string, number>; newThisMonth: number } | null;
  applications: Record<string, number> | null;
}

const REQUEST_TYPES: Record<string, string> = { PRAYER: 'Prayer', CONTACT: 'Contact', VOLUNTEER: 'Volunteer' };
const REQUEST_TONES: Record<string, string> = { PRAYER: 'bg-violet-50 text-violet-700', CONTACT: 'bg-sky-50 text-sky-700', VOLUNTEER: 'bg-emerald-50 text-emerald-700' };
const APPLICATION_TYPES: Record<string, string> = { REGISTRATION: 'Registration', MEMBERSHIP: 'Membership', BAPTISM: 'Baptism', TRANSFER: 'Transfer' };

/** Activity sentences, so word order can change per language. */
const ACTIVITY: Record<string, string> = {
  create: '{user} created {thing}', update: '{user} updated {thing}', delete: '{user} deleted {thing}',
  publish: '{user} published {thing}', unpublish: '{user} unpublished {thing}', archive: '{user} archived {thing}',
  restore: '{user} restored {thing}', login: '{user} signed in', view: '{user} viewed {thing}',
};
const ENTITIES: Record<string, string> = {
  Sermon: 'a sermon', Event: 'an event', NewsPost: 'a news article', News: 'a news article', Ministry: 'a ministry', StaffMember: 'a staff profile',
  Campaign: 'a campaign', Donation: 'a donation', Submission: 'a request', User: 'a user', Setting: 'settings', Settings: 'settings',
  MediaAsset: 'a file', Media: 'a file', Person: 'a person', ChurchClass: 'a class', ClassSession: 'a class session', ClassMember: 'a class member',
  Course: 'a course', Application: 'an application', Speaker: 'a speaker', Category: 'a category', Branch: 'a branch',
};

function countLine(t: TFn, counts: Record<string, number>, labels: Record<string, string>) {
  return Object.entries(counts).map(([k, n]) => `${n} ${t(labels[k] ?? k).toLowerCase()}`).join(' · ');
}
const total = (c: Counts) => Object.values(c ?? {}).reduce((a, b) => a + b, 0);

/** A to-do line in "Needs your attention". */
function Todo({ to, icon, title, detail }: { to: string; icon: string; title: ReactNode; detail?: ReactNode }) {
  return (
    <li>
      <Link to={to} className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50">
        <MIcon name={icon} size={18} className="text-slate-400 transition group-hover:text-brand-700" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink-900">{title}</span>
          {detail && <span className="block truncate text-xs text-slate-500">{detail}</span>}
        </span>
        <MIcon name="right" size={15} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
      </Link>
    </li>
  );
}

/** Day block used in the class and event lists. */
function DateBlock({ date, highlight, top }: { date: Date; highlight?: boolean; top: string }) {
  return (
    <span className={`flex w-12 shrink-0 flex-col items-center rounded-lg py-1.5 ${highlight ? 'bg-brand-700 text-white' : 'bg-slate-100 text-ink-900'}`}>
      <span className={`text-[0.6875rem] font-medium ${highlight ? 'text-white/80' : 'text-slate-500'}`}>{top}</span>
      <span className="font-display text-lg leading-none font-semibold tabular-nums">{date.getDate()}</span>
    </span>
  );
}

export default function Dashboard() {
  const { me, can } = useAuth();
  const { t, lang, locale } = useT();
  const { data: d, error, loading, reload, refreshing } = useApi<DashboardData>('/manage/dashboard');
  if (loading) return <DashboardSkeleton />;
  if (error || !d) return <ErrorState error={error} onRetry={reload} />;

  const admin = canManageAll(me?.role);
  const inReview = [d.sermons, d.events, d.news].reduce((n, c) => n + (c?.IN_REVIEW ?? 0), 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning, {name}' : hour < 18 ? 'Good afternoon, {name}' : 'Good evening, {name}';
  const openRequests = d.requests ? Object.values(d.requests.open).reduce((a, b) => a + b, 0) : 0;
  const openApps = d.applications ? Object.values(d.applications).reduce((a, b) => a + b, 0) : 0;
  const members = d.people?.byStage.MEMBER ?? 0;
  const peopleTotal = d.people ? Object.values(d.people.byStage).reduce((a, b) => a + b, 0) : 0;
  const weekSessions = d.classes?.sessions ?? [];
  const firstName = me?.name?.split(' ')[0] ?? '';
  // Class times are in church time, wherever this browser is.
  // Courses that use the Ethiopian clock show only that one.
  const time = (v: string, ethiopian = false) => { const hhmm = toChurchInput(v).slice(11); return ethiopian ? ethiopianClock(hhmm, null, lang) : clock12(hhmm); };
  const isToday = (v: string) => isChurchToday(v);

  const quick = [
    can('people', 'create') && { to: '/manage/people/new', label: 'Register a person', icon: 'userPlus' },
    can('events', 'create') && { to: '/manage/events/new', label: 'New event', icon: 'events' },
    can('sermons', 'create') && { to: '/manage/sermons/new', label: 'New sermon', icon: 'sermons' },
  ].filter(Boolean) as { to: string; label: string; icon: string }[];

  const todos: { to: string; icon: string; title: string; detail?: string }[] = [];
  if (inReview > 0) todos.push({ to: '/manage/approvals', icon: 'inbox', title: t(inReview === 1 ? '{n} item waiting for review' : '{n} items waiting for review', { n: inReview }), detail: t('Sermons, events or news to approve before publishing') });
  if (openApps > 0) todos.push({ to: '/manage/applications', icon: 'applications', title: t(openApps === 1 ? '{n} application to review' : '{n} applications to review', { n: openApps }), detail: countLine(t, d.applications ?? {}, APPLICATION_TYPES) });
  if (openRequests > 0) todos.push({ to: '/manage/requests', icon: 'requests', title: t(openRequests === 1 ? '{n} open request' : '{n} open requests', { n: openRequests }), detail: countLine(t, d.requests?.open ?? {}, REQUEST_TYPES) });
  if ((d.donations?.pending ?? 0) > 0) todos.push({ to: '/manage/donations', icon: 'donations', title: t(d.donations!.pending === 1 ? '{n} pledge to confirm' : '{n} pledges to confirm', { n: d.donations!.pending }), detail: t('Gifts waiting for confirmation') });
  const today = weekSessions.filter((s) => isToday(s.startsAt));
  if (today.length) todos.push({ to: `/manage/classes/${today[0].class.id}`, icon: 'classes', title: t(today.length === 1 ? '{n} class today' : '{n} classes today', { n: today.length }), detail: today.map((s) => `${s.class.name} ${time(s.startsAt, s.class.course?.ethiopianTime)}`).join(' · ') });

  const stats = [
    d.people && { label: t('People'), value: peopleTotal, hint: t('{members} members · {n} new this month', { members, n: d.people.newThisMonth }), icon: 'people', to: '/manage/people' },
    d.classes && { label: admin ? t('Classes running') : t('Your classes'), value: d.classes.active, hint: t(weekSessions.length === 1 ? '{n} session in the next 7 days' : '{n} sessions in the next 7 days', { n: weekSessions.length }), icon: 'classes', to: '/manage/classes' },
    d.requests && { label: t('Open requests'), value: openRequests, hint: openRequests ? countLine(t, d.requests.open, REQUEST_TYPES) : t('All caught up'), icon: 'requests', to: '/manage/requests' },
    d.sermons && { label: t('Sermons'), value: total(d.sermons), hint: countLine(t, d.sermons, STATUS_LABELS) || t('None yet'), icon: 'sermons', to: '/manage/sermons' },
    d.events && { label: t('Events'), value: total(d.events), hint: countLine(t, d.events, STATUS_LABELS) || t('None yet'), icon: 'events', to: '/manage/events' },
  ].filter(Boolean).slice(0, 4) as { label: string; value: number; hint: string; icon: string; to: string }[];

  const branchColumns: TableCol<BranchRow>[] = [
    { id: 'name', accessorKey: 'name', header: t('Branch'), sortFn: 'text', cell: ({ row: { original: b } }) => <Link to={`/manage/branches/${b.id}`} className="font-semibold text-ink-900 hover:text-brand-700">{b.name}</Link> },
    { id: 'enabled', accessorKey: 'enabled', header: t('Status'), cell: ({ row: { original: b } }) => (b.enabled ? <Pill tone="green">{t('Enabled')}</Pill> : <Pill>{t('Disabled')}</Pill>) },
    { id: 'sermons', header: t('Sermons'), accessorFn: (b) => b._count.sermons },
    { id: 'events', header: t('Events'), accessorFn: (b) => b._count.events },
    { id: 'news', header: t('News'), accessorFn: (b) => b._count.news },
    { id: 'users', header: t('Users'), accessorFn: (b) => b._count.users },
    { id: 'updatedAt', header: t('Updated'), accessorFn: (b) => new Date(b.updatedAt).getTime(), meta: { className: 'text-slate-500' }, cell: ({ row: { original: b } }) => formatDate(b.updatedAt) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(greeting, { name: firstName })}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-2">
            <span>{new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span aria-hidden className="text-slate-300">·</span>
            <span>{todos.length ? t(todos.length === 1 ? '{n} thing needs your attention.' : '{n} things need your attention.', { n: todos.length }) : t('Everything is up to date.')}</span>
            {refreshing && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-700" aria-label={t('Updating')} />}
          </span>
        }
        actions={quick.slice(0, 1).map((q) => (
          <Link key={q.to} to={q.to} className="btn-primary">
            <MIcon name={q.icon} size={16} /> {t(q.label)}
          </Link>
        ))}
      />

      {stats.length > 0 && (
        <StatRow>{stats.map((st) => <StatCard key={st.to} {...st} />)}</StatRow>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel title={t('Needs your attention')} description={t('Things waiting on you or your team')} flush>
          {todos.length === 0 ? (
            <EmptyState compact icon="check" title={t('You’re all caught up')} text={t('New requests, applications and reviews show up here.')} />
          ) : (
            <ul className="divide-y divide-slate-100">{todos.map((td) => <Todo key={td.to + td.title} {...td} />)}</ul>
          )}
        </Panel>

        {d.classes && (
          <Panel title={admin ? t('Classes this week') : t('Your classes this week')} action={{ to: '/manage/classes', label: t('All classes') }} flush>
            {weekSessions.length === 0 ? <EmptyState compact icon="classes" title={t('No class sessions in the next 7 days.')} /> : (
              <ul className="divide-y divide-slate-100">
                {weekSessions.map((s) => {
                  const date = churchLocal(s.startsAt);
                  const room = s.location ?? s.class.location;
                  return (
                    <li key={s.id}>
                      <Link to={`/manage/classes/${s.class.id}`} className="group flex items-center gap-4 px-5 py-3 transition hover:bg-slate-50">
                        <DateBlock date={date} highlight={isToday(s.startsAt)} top={isToday(s.startsAt) ? t('Today') : date.toLocaleDateString(locale, { weekday: 'short' })} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900 group-hover:text-brand-700">{s.class.name}</span>
                          <span className="block truncate text-xs text-slate-500">
                            {s.class.course?.ethiopianTime && `${ethiopianDayMonth(s.startsAt, lang)}, `}{time(s.startsAt, s.class.course?.ethiopianTime)}{room && ` · ${room}`}{admin && ` · ${s.class.teacher.name}`}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-medium text-slate-500 tabular-nums">
                          {t(s.class._count.members === 1 ? '{n} student' : '{n} students', { n: s.class._count.members })}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {d.upcoming && (
          <Panel title={t('Upcoming events')} action={{ to: '/manage/events', label: t('All events') }} flush>
            {d.upcoming.length === 0 ? <EmptyState compact icon="events" title={t('No upcoming events.')} /> : (
              <ul className="divide-y divide-slate-100">
                {d.upcoming.map((e) => {
                  const date = new Date(e.startsAt);
                  return (
                    <li key={e.id}>
                      <Link to={`/manage/events/${e.id}`} className="group flex items-center gap-4 px-5 py-3 transition hover:bg-slate-50">
                        <DateBlock date={date} top={date.toLocaleDateString(locale, { month: 'short' })} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900 group-hover:text-brand-700">{e.title}</span>
                          <span className="block text-xs text-slate-500">{formatDateTime(e.startsAt)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        )}

        {d.requests && (
          <Panel title={t('Recent requests')} action={{ to: '/manage/requests', label: t('All requests') }} flush>
            {d.requests.recent.length === 0 ? <EmptyState compact icon="requests" title={t('No requests yet.')} /> : (
              <ul className="divide-y divide-slate-100">
                {d.requests.recent.map((r) => (
                  <li key={r.id}>
                    <Link to={`/manage/requests/${r.id}`} className="group flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 font-display text-xs font-semibold text-slate-600">{initials(r.name ?? 'Anonymous')}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900 group-hover:text-brand-700">{r.name ?? t('Anonymous')}{r.restricted && ' 🔒'}</span>
                        <span className="block truncate text-xs text-slate-500">{r.subject ?? formatDate(r.createdAt)}</span>
                      </span>
                      <span className={`badge ${REQUEST_TONES[r.type] ?? 'bg-slate-100 text-slate-600'}`}>{t(REQUEST_TYPES[r.type] ?? r.type)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {d.campaigns && (
          <Panel title={t('Active campaigns')} action={{ to: '/manage/campaigns', label: t('All campaigns') }}>
            {d.campaigns.length === 0 ? <EmptyState compact icon="campaigns" title={t('No active campaigns.')} /> : (
              <ul className="space-y-5">
                {d.campaigns.map((c) => {
                  const pct = c.goalAmount ? Math.min(100, Math.round((c.raised / Number(c.goalAmount)) * 100)) : null;
                  return (
                    <li key={c.id}>
                      <Link to={`/manage/campaigns/${c.id}`} className="group block">
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="truncate font-semibold text-ink-900 group-hover:text-brand-700">{c.title}</span>
                          {pct !== null && <span className="shrink-0 font-semibold text-ink-900 tabular-nums">{pct}%</span>}
                        </div>
                        {pct !== null && (
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-brand-700" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                        <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                          {c.goalAmount ? t('{raised} of {goal}', { raised: formatMoney(c.raised, c.currency), goal: formatMoney(c.goalAmount, c.currency) }) : t('{raised} raised', { raised: formatMoney(c.raised, c.currency) })}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        )}

        {d.donations && (
          <Panel title={t('Giving — last 30 days')} action={{ to: '/manage/donations', label: t('Donations') }}>
            {d.donations.last30Days.length === 0 ? <EmptyState compact icon="donations" title={t('No completed gifts in the last 30 days.')} /> : (
              <ul className="divide-y divide-slate-100">
                {d.donations.last30Days.map((g) => (
                  <li key={g.currency} className="flex items-baseline justify-between py-3 first:pt-0">
                    <span className="font-display text-2xl font-semibold text-ink-900 tabular-nums">{formatMoney(g.amount, g.currency)}</span>
                    <span className="text-sm text-slate-500">{t(g.count === 1 ? '{n} gift' : '{n} gifts', { n: g.count })}</span>
                  </li>
                ))}
              </ul>
            )}
            {d.donations.pending > 0 && (
              <Link to="/manage/donations" className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100">
                <MIcon name="clock" size={15} />
                {t(d.donations.pending === 1 ? '{n} pledge waiting to be confirmed' : '{n} pledges waiting to be confirmed', { n: d.donations.pending })}
              </Link>
            )}
          </Panel>
        )}
      </div>

      {d.branches.length > 1 && (
        <section className="space-y-3">
          <h2 className="font-display text-base font-semibold text-ink-900">{t('Branches')}</h2>
          <DataTable label={t('Branches')} data={d.branches} columns={branchColumns} getRowId={(b) => b.id} rowHref={(b) => `/manage/branches/${b.id}`} />
        </section>
      )}

      {d.recentActivity && (
        <Panel title={t('Recent activity')} action={can('audit') ? { to: '/manage/audit', label: t('Audit log') } : undefined}>
          {d.recentActivity.length === 0 ? <EmptyState compact icon="clock" title={t('No activity yet.')} /> : (
            <ol className="relative space-y-4 before:absolute before:top-3 before:bottom-3 before:left-[1.0625rem] before:w-px before:bg-slate-200">
              {d.recentActivity.map((a) => {
                const user = a.user?.name ?? t('System');
                const thing = t(ENTITIES[a.entity] ?? a.entity.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase());
                return (
                  <li key={a.id} className="relative flex gap-3">
                    <span className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white bg-slate-100 font-display text-[0.6875rem] font-semibold text-slate-600">
                      {initials(a.user?.name ?? 'System')}
                    </span>
                    <div className="min-w-0 pt-1 text-sm">
                      <p className="text-slate-700">
                        {ACTIVITY[a.action] ? t(ACTIVITY[a.action], { user, thing }) : `${user} ${a.action} ${thing}`}
                        {a.summary && <span className="text-slate-500"> — {a.summary}</span>}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400"><MIcon name="clock" size={12} /> {formatDateTime(a.createdAt)}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
      )}
    </div>
  );
}
