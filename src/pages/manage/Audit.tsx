import { Fragment, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ErrorState, Pagination } from '../../components/ui';
import { DataTable, TableCol } from '../../components/DataTable';
import { Pill } from './cells';
import { Page, qs, useApi } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { TFn, useT } from '../../lib/i18n';
import { Select } from '../../components/Select';
import { MIcon } from './ManageLayout';
import { EmptyState, PageHeader, Panel } from './kit';
import { ActivitySkeleton, TableSkeleton } from './skeletons';

interface AuditRow { id: string; action: string; entity: string; entityId: string | null; summary: string | null; changes: Record<string, { from: unknown; to: unknown }> | null; createdAt: string; user: { name: string; email: string } | null }
interface LoginRow { id: string; email: string; success: boolean; ip: string | null; userAgent: string | null; createdAt: string }

/** Record types offered in the filter, in menu order. */
const RECORD_TYPES: Record<string, string> = {
  StaffMember: 'Leadership & staff', Ministry: 'Ministries', Sermon: 'Sermons', Event: 'Events', NewsPost: 'News', Campaign: 'Campaigns',
  Donation: 'Donations', Submission: 'Requests', Media: 'Media', User: 'Users', Setting: 'Settings',
};

/** Singular names for record types shown in the activity list. Unknown types are shown as recorded. */
const ENTITY_LABELS: Record<string, string> = {
  StaffMember: 'Staff profile', Ministry: 'Ministry', Sermon: 'Sermon', Event: 'Event', NewsPost: 'News article', Campaign: 'Campaign',
  Donation: 'Donation', Submission: 'Request', Media: 'File', MediaAsset: 'File', User: 'User', Setting: 'Settings', Person: 'Person',
  ChurchClass: 'Class', Course: 'Course', Application: 'Application', ApplicationDocument: 'Application document', Speaker: 'Speaker',
  Category: 'Category', SermonCategory: 'Sermon category', Branch: 'Branch',
};

/** Action names as recorded by the API. Unknown actions are shown as recorded. */
const ACTION_LABELS: Record<string, string> = {
  create: 'Created', update: 'Updated', delete: 'Deleted', publish: 'Published', unpublish: 'Unpublished', archive: 'Archived',
  restore: 'Restored', approve: 'Approved', decline: 'Declined', reject: 'Rejected', return: 'Returned for changes', view: 'Viewed',
  export: 'Exported', complete: 'Completed', attendance: 'Attendance taken', 'password.change': 'Password changed', login: 'Signed in',
  'session-cancel': 'Session cancelled', 'session-reschedule': 'Session rescheduled', 'session-restore': 'Session restored',
  'session-room': 'Session room changed', 'session-update': 'Session updated',
  'test-message': 'Test message',
};

const ACTION_TONES: Record<string, string> = {
  create: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15', delete: 'bg-red-50 text-red-700 ring-red-600/15',
  publish: 'bg-sky-50 text-sky-700 ring-sky-600/15', approve: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  decline: 'bg-amber-50 text-amber-700 ring-amber-600/15', reject: 'bg-amber-50 text-amber-700 ring-amber-600/15',
};

/** Shortens a browser user-agent to something readable, e.g. "Chrome on Windows". */
function deviceName(t: TFn, ua: string | null) {
  if (!ua) return null;
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : null;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null;
  return browser && os ? t('{browser} on {os}', { browser, os }) : browser ?? os;
}

/** Segmented filter control. */
function Segmented<V extends string>({ value, onChange, items, label }: { value: V; onChange: (v: V) => void; items: { value: V; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-0.5 [scrollbar-width:none]">
      {items.map((i) => {
        const on = i.value === value;
        return (
          <button key={i.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(i.value)}
            className={`shrink-0 rounded-md px-3 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${on ? 'bg-white text-ink-900 shadow-sm ring-1 ring-slate-900/5' : 'text-slate-600 hover:text-ink-900'}`}>
            {i.label}
          </button>
        );
      })}
    </div>
  );
}

export default function Audit() {
  const { t, lang } = useT();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<'changes' | 'logins'>('changes');
  const entityId = params.get('entityId') ?? '';
  const entity = params.get('entity') ?? '';
  const [page, setPage] = useState(1);
  const [failedOnly, setFailedOnly] = useState(false);
  const changes = useApi<Page<AuditRow>>(tab === 'changes' ? `/manage/audit${qs({ entityId, entity, page })}` : null);
  const logins = useApi<Page<LoginRow>>(tab === 'logins' ? `/manage/audit/logins${qs({ page, failed: failedOnly || undefined })}` : null);

  const loginColumns = useMemo<TableCol<LoginRow>[]>(() => [
    { id: 'createdAt', header: t('Time'), accessorFn: (l) => new Date(l.createdAt).getTime(), meta: { className: 'whitespace-nowrap' }, cell: ({ row: { original: l } }) => formatDateTime(l.createdAt) },
    { id: 'email', accessorKey: 'email', header: t('Email'), sortFn: 'text', meta: { className: 'font-medium text-ink-900' } },
    { id: 'success', accessorKey: 'success', header: t('Result'), cell: ({ row: { original: l } }) => (l.success ? <Pill tone="green">{t('Signed in')}</Pill> : <Pill tone="red">{t('Failed')}</Pill>) },
    { id: 'ip', accessorKey: 'ip', header: t('IP address'), meta: { className: 'font-mono text-xs text-slate-500' } },
    {
      id: 'device', header: t('Device'), enableSorting: false, meta: { className: 'max-w-xs text-xs text-slate-500' },
      cell: ({ row: { original: l } }) => <span className="block max-w-64 truncate" title={l.userAgent ?? ''}>{deviceName(t, l.userAgent) ?? l.userAgent ?? '—'}</span>,
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [t, lang]);

  return (
    <div className="space-y-6">
      <PageHeader title={t('Security and audit')} description={t('A record of changes made in the management area and of every sign-in attempt.')}>
        <Segmented label={t('Audit views')} value={tab} onChange={(v) => { setTab(v); setPage(1); }}
          items={[{ value: 'changes', label: t('Content changes') }, { value: 'logins', label: t('Sign-in history') }]} />
      </PageHeader>

      <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <MIcon name="info" size={17} className="mt-0.5 shrink-0 text-sky-600" />
        <p className="min-w-0"><strong className="font-semibold text-ink-900">{t('Backups')}:</strong> {t('Database backups are configured on the hosting platform (see the deployment guide). Confirm the latest backup there regularly.')}</p>
      </div>

      {tab === 'changes' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Select className="w-full sm:max-w-56" aria-label={t('Record type')} value={entity} onChange={(v) => { const n = new URLSearchParams(params); v ? n.set('entity', v) : n.delete('entity'); setParams(n); setPage(1); }}
              options={[{ value: '', label: t('All record types') }, ...Object.entries(RECORD_TYPES).map(([value, label]) => ({ value, label: t(label) }))]} />
            {entityId && <button className="btn-secondary" onClick={() => setParams({})}>{t('Show all records')}</button>}
          </div>
          {changes.loading && <ActivitySkeleton />}
          {changes.error && <ErrorState error={changes.error} onRetry={changes.reload} />}
          {changes.data && (
            <Panel flush>
              {changes.data.items.length === 0 ? (
                <EmptyState icon="audit" title={t('No activity recorded.')} text={t('Changes to content, users and settings will appear here.')} />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {changes.data.items.map((a) => (
                    <li key={a.id} className="px-5 py-4 text-sm">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-ink-900">{a.user?.name ?? t('System')}</span>
                        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ACTION_TONES[a.action] ?? 'bg-slate-50 text-slate-700 ring-slate-500/15'}`}>
                          {ACTION_LABELS[a.action] ? t(ACTION_LABELS[a.action]) : a.action}
                        </span>
                        <span className="text-slate-700">{ENTITY_LABELS[a.entity] ? t(ENTITY_LABELS[a.entity]) : a.entity}</span>
                        <span className="ml-auto text-xs whitespace-nowrap text-slate-500">{formatDateTime(a.createdAt)}</span>
                      </div>
                      {a.summary && <p className="mt-1 break-words text-slate-600">{a.summary}</p>}
                      {a.changes && Object.keys(a.changes).length > 0 && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-medium text-brand-700">{t('{n} field(s) changed', { n: Object.keys(a.changes).length })}</summary>
                          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs">
                            {Object.entries(a.changes).map(([k, v]) => (
                              <Fragment key={k}><dt className="font-medium text-ink-900">{k}</dt><dd className="break-all text-slate-600">{String(v.from ?? '∅')} → {String(v.to ?? '∅')}</dd></Fragment>
                            ))}
                          </dl>
                        </details>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
          {changes.data && <Pagination page={changes.data.page} pageSize={changes.data.pageSize} total={changes.data.total} onPage={setPage} label={t('results')} />}
        </>
      )}

      {tab === 'logins' && (
        <>
          <Segmented label={t('Failed attempts only')} value={failedOnly ? 'failed' : 'all'} onChange={(v) => { setFailedOnly(v === 'failed'); setPage(1); }}
            items={[{ value: 'all', label: t('All sign-ins') }, { value: 'failed', label: t('Failed attempts only') }]} />
          {logins.loading && <TableSkeleton columns={4} />}
          {logins.error && <ErrorState error={logins.error} onRetry={logins.reload} />}
          {logins.data && (
            <DataTable
              label={t('Sign-in history (sorting applies to this page)')}
              data={logins.data.items}
              columns={loginColumns}
              getRowId={(l) => l.id}
              refreshing={logins.refreshing}
              storageKey="manage-logins"
              empty={failedOnly ? t('No failed sign-in attempts.') : t('No sign-ins recorded yet.')}
              footer={logins.data.total > logins.data.pageSize ? <Pagination compact page={logins.data.page} pageSize={logins.data.pageSize} total={logins.data.total} onPage={setPage} label={t('sign-ins')} /> : undefined}
            />
          )}
        </>
      )}
    </div>
  );
}
