import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ErrorState, Pagination } from '../../components/ui';
import { SubmitButton, useAction } from '../../components/feedback';
import { api, apiUrl, Page, qs, useApi } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDateTime } from '../../lib/format';
import { TFn, useT } from '../../lib/i18n';
import { APP_SECTIONS, APP_TYPES, AppType, answerText, QField } from '../../lib/applications';
import { Select } from '../../components/Select';
import { SearchBox } from './cells';
import { Badge, Segmented } from './Classes';
import { MIcon } from './ManageLayout';
import { timeAgo } from './Notifications';
import { PERSON_STAGES } from './resources';
import { EmptyState, PageHeader, Panel } from './kit';
import { RecordListSkeleton, RecordSkeleton } from './skeletons';

type AppStatus = 'NEW' | 'IN_REVIEW' | 'APPROVED' | 'DECLINED';
const STATUS_LABEL: Record<AppStatus, string> = { NEW: 'New', IN_REVIEW: 'In review', APPROVED: 'Approved', DECLINED: 'Declined' };
const STATUS_TONE: Record<AppStatus, 'sky' | 'amber' | 'emerald' | 'slate'> = { NEW: 'sky', IN_REVIEW: 'amber', APPROVED: 'emerald', DECLINED: 'slate' };
const TYPE_ICON: Record<AppType, string> = { REGISTRATION: 'send', MEMBERSHIP: 'users', BAPTISM: 'star', TRANSFER: 'reply' };

interface AppRow {
  id: string; type: AppType; status: AppStatus; fullName: string; phone: string; createdAt: string; reviewedAt: string | null;
  _count: { documents: number };
}

interface AppDetail {
  id: string; type: AppType; status: AppStatus; fullName: string; phone: string; email: string | null; createdAt: string;
  answers: Record<string, unknown>; reviewNote: string | null; reviewedAt: string | null; reviewedBy: { name: string } | null;
  person: { id: string; fullName: string; stage: string } | null;
  documents: { id: string; fileName: string; mimeType: string; size: number }[];
  matches: { id: string; fullName: string; phone: string | null; stage: string }[];
}

/** A stored answer as shown to the reviewer: option labels translated, dates in the interface language. */
function answerLabel(t: TFn, locale: string, field: QField, value: unknown): string {
  const text = answerText(field, value);
  if (!text) return '';
  if (field.options) {
    const option = field.options.find((o) => o.value === value);
    return option ? t(option.label) : text;
  }
  if (field.type === 'date' && typeof value === 'string') {
    const d = new Date(value + 'T12:00:00');
    return Number.isNaN(d.getTime()) ? text : d.toLocaleDateString(locale, { dateStyle: 'long' });
  }
  return text;
}

const stageLabel = (t: TFn, stage: string) => (PERSON_STAGES[stage] ? t(PERSON_STAGES[stage]) : stage);

export function ApplicationsList() {
  const { t, locale } = useT();
  const [params, setParams] = useSearchParams();
  const type = params.get('type') ?? '';
  const status = params.get('status') ?? 'OPEN';
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data, error, loading, reload } = useApi<Page<AppRow> & { open: Partial<Record<AppType, number>> }>(`/manage/applications${qs({ type, status, q, page })}`);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    next.delete('page');
    setParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Applications')}
        description={t('Membership, baptism and transfer forms from the website, and registrations from the Telegram bot. Approving one adds the person to the register. Answers and documents are encrypted, and opening one is recorded.')}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(APP_TYPES) as AppType[]).map((k) => {
          const waiting = data?.open[k] ?? 0;
          const on = type === k;
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => set('type', on ? '' : k)}
              className={`card flex min-w-0 items-center gap-4 p-4 text-left transition ${on ? 'border-brand-700 ring-1 ring-brand-700' : 'hover:border-slate-300 hover:shadow-md'}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-700'}`}><MIcon name={TYPE_ICON[k]} size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display font-semibold text-ink-900">{t(APP_TYPES[k].short)}</span>
                <span className="block text-xs text-slate-500 tabular-nums">{t('{n} waiting', { n: waiting })}</span>
              </span>
              {waiting > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-100 px-1.5 text-xs font-bold text-amber-800 tabular-nums">{waiting}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={(v) => set('q', v)} placeholder={t('Search name or phone…')} label={t('Search')} />
        <Segmented label={t('Status')} value={status} onChange={(v) => set('status', v)}
          options={[{ value: 'OPEN', label: t('Waiting') }, { value: 'APPROVED', label: t('Approved') }, { value: 'DECLINED', label: t('Declined') }, { value: '', label: t('All') }]} />
      </div>

      {loading && !data ? <RecordListSkeleton /> : error ? <ErrorState error={error} onRetry={reload} /> : !data || data.items.length === 0 ? (
        <div className="card">
          <EmptyState icon={status === 'OPEN' ? 'check' : 'applications'} title={status === 'OPEN' ? t('Nothing waiting') : t('No applications')}
            text={<>{t('Forms are filled in on the website at')} <Link className="link" to="/join" target="_blank">/join</Link></>} />
        </div>
      ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {data.items.map((a) => (
            <li key={a.id}>
              <Link to={`/manage/applications/${a.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50 sm:gap-4 sm:px-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><MIcon name={TYPE_ICON[a.type]} size={16} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 truncate font-semibold text-ink-900">{a.fullName}</span>
                    <Badge tone={STATUS_TONE[a.status]}>{t(STATUS_LABEL[a.status])}</Badge>
                  </div>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                    <span>{t(APP_TYPES[a.type].short)}</span><span className="tabular-nums">{a.phone}</span><span>{timeAgo(a.createdAt, t, locale)}</span>
                    {a._count.documents > 0 && <span className="inline-flex items-center gap-1 tabular-nums"><MIcon name="file" size={12} /> {t(a._count.documents === 1 ? '{n} document' : '{n} documents', { n: a._count.documents })}</span>}
                  </p>
                </div>
                <MIcon name="right" size={16} className="shrink-0 text-slate-300" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => setParams({ ...Object.fromEntries(params), page: String(p) })} />}
    </div>
  );
}

export function ApplicationDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const { t, locale } = useT();
  const { data, error, loading, setData } = useApi<AppDetail>(`/manage/applications/${id}`);
  const action = useAction();
  const [note, setNote] = useState<string | null>(null);
  const [linkTo, setLinkTo] = useState<string>('');
  const [declining, setDeclining] = useState(false);
  const [groupId, setGroupId] = useState('');
  const { data: groups } = useApi<{ items: { id: string; name: string }[] }>(data?.status === 'NEW' || data?.status === 'IN_REVIEW' ? '/manage/groups' : null);

  if (loading && !data) return <RecordSkeleton answers />;
  if (error || !data) return <ErrorState error={error} />;
  const a = data;
  const open = a.status === 'NEW' || a.status === 'IN_REVIEW';
  const canDecide = can('applications', 'update') && open;
  const sections = APP_SECTIONS[a.type];
  const received = formatDateTime(a.createdAt);

  const decide = (decision: 'approve' | 'decline') =>
    action.run(decision, async () => {
      const next = await api<AppDetail>(`/manage/applications/${a.id}/decision`, { method: 'POST', json: { decision, note: note ?? undefined, personId: linkTo || undefined, groupId: groupId || undefined } });
      setData({ ...a, ...next, matches: a.matches });
      setDeclining(false);
    }, decision === 'approve' ? t('Approved. {name} is in the register.', { name: a.fullName }) : t('Application declined'));

  const markReview = () => action.run('review', async () => {
    const next = await api<AppDetail>(`/manage/applications/${a.id}`, { method: 'PATCH', json: { status: 'IN_REVIEW', note: note ?? undefined } });
    setData({ ...a, ...next, matches: a.matches });
  }, t('Marked as in review'));

  return (
    <div>
      <PageHeader
        back={{ to: '/manage/applications', label: t('Applications') }}
        title={a.fullName}
        badges={<Badge tone={STATUS_TONE[a.status]}>{t(STATUS_LABEL[a.status])}</Badge>}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-1.5">
            <MIcon name={TYPE_ICON[a.type]} size={14} className="text-slate-400" />
            {t('{type} · received {date}', { type: t(APP_TYPES[a.type].title), date: received })}
          </span>
        }
      />

      <div className="split">
        <div className="stack min-w-0">
          {sections.map((s) => {
            const rows = s.fields.filter((f) => answerText(f, a.answers[f.name]));
            if (!rows.length) return null;
            return (
              <Panel key={s.title} title={t(s.title)}>
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {rows.map((f) => {
                    const text = answerLabel(t, locale, f, a.answers[f.name]);
                    return (
                      <div key={f.name} className={`min-w-0 ${f.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                        <dt className="text-xs font-medium text-slate-500">{t(f.label)}</dt>
                        <dd className={`mt-0.5 break-words text-ink-900 ${f.type === 'textarea' ? 'leading-relaxed whitespace-pre-wrap' : 'font-medium'}`}>
                          {f.type === 'tel' ? <a className="link tabular-nums" href={`tel:${String(a.answers[f.name]).replace(/\s+/g, '')}`}>{text}</a> : text}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </Panel>
            );
          })}
          {a.documents.length > 0 && (
            <Panel title={t('Documents')}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {a.documents.map((d) => (
                  <li key={d.id} className="min-w-0">
                    <a href={apiUrl(`/manage/applications/${a.id}/documents/${d.id}`)} target="_blank" rel="noreferrer"
                      className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-slate-300 hover:bg-slate-50">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600"><MIcon name={d.mimeType === 'application/pdf' ? 'file' : 'image'} size={16} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900">{d.fileName}</span>
                        <span className="block text-xs text-slate-500 tabular-nums">
                          {t('{size} · opens in a new tab', { size: d.size < 1024 * 1024 ? `${Math.max(1, Math.round(d.size / 1024)).toLocaleString(locale)} KB` : `${(d.size / 1024 / 1024).toLocaleString(locale, { maximumFractionDigits: 1 })} MB` })}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="side"><div className="stack">
          {a.person && (
            <Link to={`/manage/people/${a.person.id}`} className="card flex items-center gap-3 p-4 transition hover:border-slate-300 hover:shadow-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><MIcon name="user" size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-slate-500">{t('In the register as')}</span>
                <span className="block truncate font-semibold text-ink-900">{a.person.fullName} · {stageLabel(t, a.person.stage)}</span>
              </span>
              <MIcon name="right" size={15} className="shrink-0 text-slate-300" />
            </Link>
          )}

          {canDecide ? (
            <Panel title={t('Decision')}>
              <div className="space-y-4">
                {a.matches.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-semibold">{t('Already in the register?')}</p>
                    <p className="mt-0.5 text-xs text-amber-800/80">{t('Someone with the same phone number exists. Link to them instead of adding a duplicate.')}</p>
                    <div className="mt-2 space-y-1.5">
                      {[{ id: '', fullName: t('Add as a new person'), phone: null, stage: '' }, ...a.matches].map((m) => (
                        <label key={m.id || 'new'} className="flex cursor-pointer items-center gap-2 text-sm">
                          <input type="radio" name="link-to" checked={linkTo === m.id} onChange={() => setLinkTo(m.id)} />
                          <span className="min-w-0">{m.fullName}{m.stage && <span className="text-xs text-amber-800/70"> · {stageLabel(t, m.stage)}</span>}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <label className="label" htmlFor="app-note">{t('Note')} <span className="font-normal text-slate-400">{t('(staff only)')}</span></label>
                  <textarea id="app-note" className="input min-h-20" maxLength={2000} value={note ?? a.reviewNote ?? ''} onChange={(e) => setNote(e.target.value)} placeholder={t('e.g. Met on Sunday, attending the membership class in January.')} />
                </div>
                {!!groups?.items.length && (
                  <div>
                    <label className="label" htmlFor="app-group">{t('Add to a group')} <span className="font-normal text-slate-400">{t('(optional)')}</span></label>
                    <Select id="app-group" value={groupId} onChange={setGroupId} options={[{ value: '', label: t('None') }, ...groups.items.map((g) => ({ value: g.id, label: g.name }))]} />
                  </div>
                )}
                {!declining ? (
                  <div className="space-y-2">
                    <SubmitButton type="button" className="btn w-full bg-emerald-600 text-white hover:bg-emerald-700" pending={action.pending === 'approve'} pendingLabel={t('Approving…')} disabled={!!action.pending} onClick={() => void decide('approve')}>
                      <MIcon name="check" size={15} /> {t('Approve and add to the register')}
                    </SubmitButton>
                    <div className="grid grid-cols-2 gap-2">
                      {a.status === 'NEW' && (
                        <SubmitButton type="button" className="btn-secondary !py-2" pending={action.pending === 'review'} pendingLabel={t('Saving…')} disabled={!!action.pending} onClick={() => void markReview()}>{t('In review')}</SubmitButton>
                      )}
                      <button type="button" className={`btn border border-red-200 bg-red-50 !py-2 text-red-700 hover:border-red-300 hover:bg-red-100 ${a.status === 'NEW' ? '' : 'col-span-2'}`} disabled={!!action.pending} onClick={() => setDeclining(true)}>{t('Decline')}</button>
                    </div>
                    <p className="text-xs text-slate-500">
                      {a.type === 'REGISTRATION' ? t('Approving adds them to the register and connects their Telegram. The bot tells them either way.') : a.type === 'BAPTISM' ? t('Approving records them as a baptism candidate (new believer). Mark the baptism on their record once it happens.') : t('Approving records them as a member from today.')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 rounded-lg border border-red-100 bg-red-50/60 p-3">
                    <p className="text-sm text-red-900">{t('Decline this application? Add a note above for the record.')}</p>
                    <div className="flex justify-end gap-2">
                      <button type="button" className="btn !px-4 !py-2 text-slate-600 hover:bg-white" onClick={() => setDeclining(false)}>{t('Cancel')}</button>
                      <SubmitButton type="button" className="btn-danger !px-4 !py-2" pending={action.pending === 'decline'} pendingLabel={t('Declining…')} onClick={() => void decide('decline')}>{t('Decline')}</SubmitButton>
                    </div>
                  </div>
                )}
              </div>
            </Panel>
          ) : (
            <Panel title={t(STATUS_LABEL[a.status])}>
              <div className="space-y-2 text-sm">
                {a.reviewedBy && <p className="text-slate-500">{a.reviewedAt ? t('By {name}, {when}', { name: a.reviewedBy.name, when: timeAgo(a.reviewedAt, t, locale) }) : t('By {name}', { name: a.reviewedBy.name })}</p>}
                {a.reviewNote && <p className="rounded-lg bg-slate-50 p-3 whitespace-pre-wrap text-slate-700">{a.reviewNote}</p>}
                {!a.reviewedBy && !a.reviewNote && <p className="text-slate-400">{t('No review note.')}</p>}
              </div>
            </Panel>
          )}

          <Panel title={t('Contact details')}>
            <div className="space-y-2 text-sm">
              <a href={`tel:${a.phone.replace(/\s+/g, '')}`} className="flex items-center gap-2 font-semibold text-ink-900 tabular-nums hover:text-brand-700"><MIcon name="phone" size={15} className="text-slate-400" /> {a.phone}</a>
              {a.email && <a href={`mailto:${a.email}`} className="flex min-w-0 items-center gap-2 break-all text-slate-700 hover:text-brand-700"><MIcon name="mail" size={15} className="shrink-0 text-slate-400" /> {a.email}</a>}
            </div>
          </Panel>
        </div></aside>
      </div>
    </div>
  );
}
