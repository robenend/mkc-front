import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ErrorState, Pagination } from '../../components/ui';
import { api, Page, qs, useApi } from '../../lib/api';
import { Spinner, SubmitButton, useAction } from '../../components/feedback';
import { ROLE_LABELS, Role, useAuth } from '../../lib/auth';
import { formatDateTime } from '../../lib/format';
import { useT } from '../../lib/i18n';
import { Select } from '../../components/Select';
import { Avatar, FilterChips, Pill } from './cells';
import { MIcon } from './ManageLayout';
import { timeAgo, useNotifications } from './Notifications';
import { DetailList, EmptyState, PageHeader, Panel } from './kit';
import { RecordListSkeleton, RecordSkeleton } from './skeletons';

interface Person { id: string; name: string; role?: Role }

interface Submission {
  id: string; type: 'CONTACT' | 'VOLUNTEER' | 'PRAYER'; name: string | null; email: string | null; phone: string | null; subject: string | null;
  message: string | null; notes?: string | null; status: string; restricted: boolean; consent: boolean; createdAt: string;
  branch: { name: string } | null; assignedTo: Person | null; assignedToId: string | null;
  assignedBy: Person | null; assignedAt: string | null; assignNote?: string | null;
  canAssign?: boolean;
}

/* English labels, translated where shown. */
const STATUSES: Record<string, string> = { NEW: 'New', IN_PROGRESS: 'In progress', FOLLOWED_UP: 'Followed up', CLOSED: 'Closed' };
const STATUS_TONE: Record<string, 'blue' | 'amber' | 'green' | 'slate'> = { NEW: 'blue', IN_PROGRESS: 'amber', FOLLOWED_UP: 'green', CLOSED: 'slate' };
const TYPES: Record<string, string> = { CONTACT: 'Contact', VOLUNTEER: 'Volunteer', PRAYER: 'Prayer' };
/** What one request of each type is called, e.g. as a title when there is no subject. */
const TYPE_TITLES: Record<string, string> = { CONTACT: 'Contact message', VOLUNTEER: 'Volunteer offer', PRAYER: 'Prayer request' };
const TYPE_ICON: Record<string, { icon: string; tone: string }> = {
  PRAYER: { icon: 'requests', tone: 'bg-violet-50 text-violet-700' },
  CONTACT: { icon: 'send', tone: 'bg-sky-50 text-sky-700' },
  VOLUNTEER: { icon: 'users', tone: 'bg-emerald-50 text-emerald-700' },
};

/* ------------------------------------------------------------------ list */

export function RequestsList() {
  const { t, locale } = useT();
  const [params, setParams] = useSearchParams();
  const type = params.get('type') ?? '';
  const status = params.get('status') ?? '';
  const mine = params.get('mine') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data, error, loading, reload } = useApi<Page<Submission> & { canAssign: boolean }>(`/manage/requests${qs({ type, status, mine, page })}`);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    next.delete('page');
    setParams(next);
  };
  const admin = data?.canAssign;

  return (
    <div className="space-y-6">
      <PageHeader
        title={admin === false ? t('Assigned to you') : t('Requests')}
        description={
          <>
            {admin === false
              ? t('Prayer requests, messages and volunteer offers an administrator has passed to you. You’ll get a notification when a new one is assigned.')
              : t('Prayer requests, contact messages and volunteer offers. Only administrators see them until you assign one to a pastor or leader, who is then notified.')}
            {' '}{t('Messages are encrypted, and opening one is recorded.')}
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <FilterChips label={t('Type')} value={type} onChange={(v) => set('type', v)}
            options={[{ value: '', label: t('All types') }, ...Object.entries(TYPES).map(([value, label]) => ({ value, label: t(label) }))]} />
          <FilterChips label={t('Status')} value={status} onChange={(v) => set('status', v)}
            options={[{ value: '', label: t('Any status') }, ...Object.entries(STATUSES).map(([value, label]) => ({ value, label: t(label) }))]} />
          {admin && (
            <FilterChips label={t('Assignment')} value={mine} onChange={(v) => set('mine', v)}
              options={[{ value: '', label: t('Everyone') }, { value: 'true', label: t('Assigned to me') }]} />
          )}
        </div>
      </PageHeader>

      {loading && !data ? (
        <RecordListSkeleton message />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data || data.items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="requests"
            title={admin === false ? t('Nothing assigned to you') : t('No requests')}
            text={admin === false ? t('When an administrator assigns you a request, it appears here and you get a notification.') : t('Nothing matches these filters.')}
          />
        </div>
      ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {data.items.map((s) => {
            const ic = TYPE_ICON[s.type];
            return (
              <li key={s.id}>
                <Link to={`/manage/requests/${s.id}`} className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50 sm:gap-4 sm:px-5">
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ic.tone}`}><MIcon name={ic.icon} size={16} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 truncate font-semibold text-ink-900">{s.subject || s.name || t('Anonymous')}</span>
                      <Pill tone={STATUS_TONE[s.status]}>{t(STATUSES[s.status] ?? s.status)}</Pill>
                      {s.restricted && <Pill tone="red" dot={false}>{t('Confidential')}</Pill>}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-sm break-all text-slate-500 sm:break-normal">{s.message}</p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>{t(TYPES[s.type])} · {s.name || t('No name given')}</span>
                      <span>{timeAgo(s.createdAt, t, locale)}</span>
                      {s.assignedTo ? (
                        <span className="inline-flex items-center gap-1.5 text-slate-500"><MIcon name="user" size={12} /> {s.assignedTo.name}</span>
                      ) : admin ? (
                        <span className="font-semibold text-amber-700">{t('Not assigned')}</span>
                      ) : null}
                    </p>
                  </div>
                  <MIcon name="right" size={16} className="mt-2.5 shrink-0 text-slate-300" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} label={t('requests')} onPage={(p) => setParams({ ...Object.fromEntries(params), page: String(p) })} />}
    </div>
  );
}

/* ---------------------------------------------------------------- detail */

function AssignPanel({ s, onSaved }: { s: Submission; onSaved: (next: Submission) => void }) {
  const { t, locale } = useT();
  const { data: people } = useApi<Person[]>('/manage/requests/assignees');
  const [to, setTo] = useState(s.assignedToId ?? '');
  const [note, setNote] = useState('');
  const action = useAction();
  const { refresh } = useNotifications();
  const changed = to !== (s.assignedToId ?? '');
  const person = people?.find((p) => p.id === to);

  const submit = () =>
    action.run('assign', async () => {
      onSaved(await api<Submission>(`/manage/requests/${s.id}`, { method: 'PATCH', json: { assignedToId: to || null, assignNote: to && note ? note : undefined } }));
      setNote('');
      void refresh();
    }, to
      ? (person ? t('Assigned to {name}. They’ve been notified.', { name: person.name }) : t('Assigned. They’ve been notified.'))
      : t('Request unassigned'));

  return (
    <Panel title={t('Assign')} description={t('Pass it to a pastor or leader to follow up.')}>
      <div className="space-y-4">
        {s.assignedTo && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-sm">
            <div className="flex items-center gap-2.5">
              <Avatar name={s.assignedTo.name} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink-900">{s.assignedTo.name}</p>
                <p className="text-xs text-slate-500">
                  {s.assignedBy ? t('Assigned by {name}', { name: s.assignedBy.name }) : t('Assigned')}{s.assignedAt ? ` · ${timeAgo(s.assignedAt, t, locale)}` : ''}
                </p>
              </div>
            </div>
            {s.assignNote && <p className="mt-2 border-l-2 border-brand-200 pl-3 break-words text-slate-600">“{s.assignNote}”</p>}
          </div>
        )}

        <div>
          <label className="label" htmlFor="req-assign">{s.assignedTo ? t('Reassign to') : t('Assign to')}</label>
          <Select id="req-assign" value={to} disabled={!!action.pending} onChange={setTo}
            options={[{ value: '', label: t('Nobody (unassigned)') }, ...(people ?? []).map((p) => ({ value: p.id, label: p.role ? `${p.name} · ${t(ROLE_LABELS[p.role])}` : p.name }))]} />
        </div>
        {to && changed && (
          <div>
            <label className="label" htmlFor="req-assign-note">
              {person ? t('Note for {name}', { name: person.name.split(' ')[0] }) : t('Note for them')} <span className="font-normal text-slate-400">{t('(optional)')}</span>
            </label>
            <textarea id="req-assign-note" className="input min-h-20" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder={t('e.g. Please call her this week. She asked for a home visit.')} />
          </div>
        )}
        <SubmitButton type="button" className="btn-primary w-full" pending={action.pending === 'assign'} pendingLabel={t('Sending…')} disabled={!changed || !!action.pending} onClick={() => void submit()}>
          <MIcon name="send" size={15} /> {to ? t('Assign and notify') : t('Remove assignment')}
        </SubmitButton>
        {s.restricted && <p className="text-xs text-slate-500">{t('This request is confidential: the person you assign will be able to read it.')}</p>}
      </div>
    </Panel>
  );
}

export function RequestDetail() {
  const { t, locale } = useT();
  const { id } = useParams();
  const { can, me } = useAuth();
  const { data, error, loading, setData } = useApi<Submission>(`/manage/requests/${id}`);
  const [notes, setNotes] = useState<string | null>(null);
  const action = useAction();
  if (loading && !data) return <RecordSkeleton />;
  if (error || !data) return <ErrorState error={error} />;
  const s = data;
  const admin = !!s.canAssign;
  const canLiftRestriction = me?.role === 'SUPER_ADMIN' || me?.role === 'NATIONAL_ADMIN';
  const assignedToMe = s.assignedToId === me?.id;
  const ic = TYPE_ICON[s.type];

  async function update(key: string, patch: Record<string, unknown>, success: string) {
    return action.run(key, async () => setData(await api<Submission>(`/manage/requests/${id}`, { method: 'PATCH', json: patch })), success);
  }
  const busy = !!action.pending;
  const assignedWhen = s.assignedAt ? timeAgo(s.assignedAt, t, locale) : '';

  return (
    <div>
      <PageHeader
        back={{ to: '/manage/requests', label: admin ? t('Requests') : t('Assigned to you') }}
        title={
          <span className="flex min-w-0 items-center gap-3">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ic.tone}`}><MIcon name={ic.icon} size={17} /></span>
            <span className="min-w-0 break-words">{s.subject || t(TYPE_TITLES[s.type])}</span>
          </span>
        }
        badges={
          <>
            <Pill tone={STATUS_TONE[s.status]}>{t(STATUSES[s.status] ?? s.status)}</Pill>
            {s.restricted && <Pill tone="red" dot={false}>{t('Confidential')}</Pill>}
          </>
        }
        description={t('{type} · received {date}', { type: t(TYPE_TITLES[s.type]), date: formatDateTime(s.createdAt) })}
      />

      {assignedToMe && !admin && (
        <div className="m-5 flex items-start gap-3 rounded-lg border border-violet-200 bg-violet-50/70 p-4 text-sm text-violet-950">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700"><MIcon name="user" size={16} /></span>
          <div className="min-w-0">
            <p className="font-semibold">
              {s.assignedBy
                ? (assignedWhen ? t('{name} assigned this to you {when}', { name: s.assignedBy.name, when: assignedWhen }) : t('{name} assigned this to you', { name: s.assignedBy.name }))
                : t('Assigned to you')}
            </p>
            {s.assignNote ? <p className="mt-1 break-words text-violet-900/80">“{s.assignNote}”</p> : <p className="mt-0.5 text-violet-900/70">{t('Follow up, then update the status so they know it’s done.')}</p>}
          </div>
        </div>
      )}

      <div className={`split ${assignedToMe && !admin ? 'border-t border-slate-200' : ''}`}>
        <div className="stack min-w-0">
          <Panel title={t('Message')}>
            <p className="text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap text-ink-900">{s.message}</p>
          </Panel>

          {can('requests', 'update') && (
            <Panel
              title={t('Follow-up')}
              action={busy && action.pending !== 'notes' && <span className="inline-flex items-center gap-1.5 text-xs text-slate-500"><Spinner className="h-3 w-3" /> {t('Saving…')}</span>}
            >
              <div className="space-y-5">
                <div>
                  <span className="label">{t('Status')}</span>
                  <FilterChips label={t('Status')} value={s.status}
                    onChange={(v) => v !== s.status && void update('status', { status: v }, t('Status changed to {status}', { status: t(STATUSES[v]) }))}
                    options={Object.entries(STATUSES).map(([value, label]) => ({ value, label: t(label) }))} />
                  {!admin && s.assignedBy && <p className="mt-1.5 text-xs text-slate-500">{t('{name} is notified when you change the status.', { name: s.assignedBy.name })}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="req-notes">{t('Private follow-up notes')} <span className="font-normal text-slate-400">{t('(encrypted)')}</span></label>
                  <textarea id="req-notes" className="input min-h-28" value={notes ?? s.notes ?? ''} onChange={(e) => setNotes(e.target.value)} placeholder={t('What was done, who followed up, next steps…')} disabled={action.pending === 'notes'} />
                  <SubmitButton type="button" className="btn-primary mt-2" pending={action.pending === 'notes'} pendingLabel={t('Saving notes…')} disabled={notes === null || busy}
                    onClick={() => void update('notes', { notes }, t('Notes saved')).then((ok) => ok && setNotes(null))}>{t('Save notes')}</SubmitButton>
                </div>
              </div>
            </Panel>
          )}
        </div>

        <aside className="side"><div className="stack">
          <Panel title={t('From')}>
            <div className="-my-2.5">
              <DetailList items={[
                { label: t('Name'), value: s.name ?? t('Not given') },
                { label: t('Email'), value: s.email ? <a className="link break-all" href={`mailto:${s.email}`}>{s.email}</a> : '—' },
                { label: t('Phone'), value: s.phone ? <a className="link" href={`tel:${s.phone}`}>{s.phone}</a> : '—' },
                { label: t('Consent'), value: s.consent ? t('Given') : t('Not given') },
                ...(s.branch ? [{ label: t('Branch'), value: s.branch.name }] : []),
                { label: t('Received'), value: <span className="tabular-nums">{formatDateTime(s.createdAt)}</span> },
                { label: t('Status'), value: <Pill tone={STATUS_TONE[s.status]}>{t(STATUSES[s.status] ?? s.status)}</Pill> },
                { label: t('Assigned to'), value: s.assignedTo ? s.assignedTo.name : <span className="text-amber-700">{t('Not assigned')}</span> },
              ]} />
            </div>
          </Panel>

          {admin && <AssignPanel key={s.assignedToId ?? 'none'} s={s} onSaved={setData} />}

          {admin && (
            <label className="card flex cursor-pointer items-start gap-3 p-4 text-sm">
              <input type="checkbox" className="mt-0.5" checked={s.restricted} disabled={busy || (s.restricted && !canLiftRestriction)}
                onChange={(e) => void update('restricted', { restricted: e.target.checked }, e.target.checked ? t('Marked confidential') : t('No longer confidential'))} />
              <span>
                <span className="block font-semibold text-ink-900">{t('Confidential')}</span>
                <span className="block text-xs text-slate-500">{t('Only senior administrators and the person assigned can read it.')}</span>
              </span>
            </label>
          )}
        </div></aside>
      </div>
    </div>
  );
}
