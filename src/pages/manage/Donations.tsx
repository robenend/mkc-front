import { FormEvent, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ErrorState, Pagination } from '../../components/ui';
import { DataTable, TableCol, useSortParam } from '../../components/DataTable';
import { Avatar, Dash, FilterChips, Pill, SearchBox } from './cells';
import { MIcon } from './ManageLayout';
import { api, apiUrl, Page, qs, useApi, useLastDefined } from '../../lib/api';
import { FormAlert, Spinner, SubmitButton, useAction, useSubmit, useToast } from '../../components/feedback';
import { useAuth } from '../../lib/auth';
import { formatClock, formatDate, formatMoney } from '../../lib/format';
import { TFn, useT } from '../../lib/i18n';
import { Select } from '../../components/Select';
import { useConfirm } from './confirm';
import { PageHeader, StatCard, StatRow } from './kit';
import { StatsSkeleton, TableSkeleton } from './skeletons';

interface Donation {
  id: string; amount: string; currency: string; status: string; method: string; donorName: string | null; donorEmail: string | null;
  anonymous: boolean; txRef: string; receiptNumber: string | null; createdAt: string; completedAt: string | null; note: string | null;
  provider: string; campaign: { title: string } | null; branch: { name: string } | null;
}
interface ReportRow { id: string; title: string; goalAmount: string | null; currency: string; status: string; endsAt: string | null; raised: number; gifts: number; pending: number; branch: { name: string } | null }

/* English labels, translated where shown. */
const GIFT_TONE: Record<string, 'green' | 'amber' | 'red' | 'slate'> = { COMPLETED: 'green', PENDING: 'amber', FAILED: 'red', REFUNDED: 'slate' };
const GIFT_STATUS: Record<string, string> = { COMPLETED: 'Completed', PENDING: 'Pending', FAILED: 'Failed', REFUNDED: 'Refunded' };
const METHODS: Record<string, string> = { ONLINE: 'Online', BANK_TRANSFER: 'Bank transfer', CASH: 'Cash', OTHER: 'Other' };
const statusLabel = (t: TFn, s: string) => t(GIFT_STATUS[s] ?? s[0] + s.slice(1).toLowerCase());

function reportColumns(t: TFn): TableCol<ReportRow>[] {
  return [
    { id: 'title', accessorKey: 'title', header: t('Campaign'), sortFn: 'text', meta: { className: 'font-semibold text-ink-900' } },
    { id: 'raised', accessorKey: 'raised', header: t('Raised'), meta: { className: 'whitespace-nowrap font-semibold text-ink-900 tabular-nums' }, cell: ({ row: { original: r } }) => formatMoney(r.raised, r.currency) },
    {
      id: 'progress', header: t('Progress'), accessorFn: (r) => (r.goalAmount ? r.raised / Number(r.goalAmount) : -1),
      cell: ({ row: { original: r } }) => {
        if (!r.goalAmount) return <span className="text-xs text-slate-500">{t('No goal set')}</span>;
        const pct = Math.round((r.raised / Number(r.goalAmount)) * 100);
        return (
          <div className="min-w-40">
            <div className="flex justify-between gap-2 text-xs tabular-nums"><span className="font-semibold text-ink-900">{pct}%</span><span className="text-slate-500">{t('of {goal}', { goal: formatMoney(r.goalAmount, r.currency) })}</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-700" style={{ width: `${Math.min(100, pct)}%` }} /></div>
          </div>
        );
      },
    },
    { id: 'gifts', accessorKey: 'gifts', header: t('Gifts'), meta: { className: 'tabular-nums' } },
    { id: 'pending', accessorKey: 'pending', header: t('Pending'), meta: { className: 'whitespace-nowrap tabular-nums text-slate-500' }, cell: ({ row: { original: r } }) => formatMoney(r.pending, r.currency) },
    { id: 'endsAt', header: t('Ends'), accessorFn: (r) => (r.endsAt ? new Date(r.endsAt).getTime() : Infinity), meta: { className: 'whitespace-nowrap tabular-nums' }, cell: ({ row: { original: r } }) => (r.endsAt ? formatDate(r.endsAt) : <Dash />) },
    {
      id: 'csv', header: () => <span className="sr-only">{t('Export')}</span>, enableSorting: false, meta: { className: 'w-px text-right' },
      cell: ({ row: { original: r } }) => <a className="btn-row" href={apiUrl(`/manage/donations/export.csv?campaignId=${r.id}`)}><MIcon name="download" size={13} /> CSV</a>,
    },
  ];
}

export default function Donations() {
  const { t, locale } = useT();
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<'list' | 'report' | 'record'>('list');
  const filters = { campaignId: params.get('campaignId') ?? '', status: params.get('status') ?? '', from: params.get('from') ?? '', to: params.get('to') ?? '', q: params.get('q') ?? '' };
  const page = Number(params.get('page') ?? 1);
  const { sorting, setSorting, query: sortQuery } = useSortParam();
  const list = useApi<Page<Donation> & { totals: { currency: string; amount: number; count: number }[] }>(tab === 'list' ? `/manage/donations${qs({ ...filters, page, ...sortQuery })}` : null);
  const listData = useLastDefined(list.data);
  const report = useApi<ReportRow[]>(tab === 'report' ? '/manage/donations/report' : null);
  const { data: campaigns } = useApi<Page<{ id: string; title: string }>>(can('campaigns') ? '/manage/campaigns?pageSize=200' : null);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    next.delete('page');
    setParams(next);
  };

  const action = useAction();
  const confirm = useConfirm();
  async function changeStatus(d: Donation, status: 'COMPLETED' | 'REFUNDED') {
    const refund = status === 'REFUNDED';
    const donor = d.anonymous ? t('Anonymous') : d.donorName ?? t('No name');
    const yes = await confirm({
      title: refund ? t('Mark gift {ref} as refunded?', { ref: d.txRef }) : t('Mark gift {ref} as received?', { ref: d.txRef }),
      subject: `${formatMoney(d.amount, d.currency)} · ${donor}`,
      message: refund ? t('This only updates the record. The money must be returned separately.') : undefined,
      confirmLabel: refund ? t('Mark refunded') : t('Mark received'),
      icon: refund ? 'alert' : 'check',
      danger: refund,
    });
    if (!yes) return;
    const ok = await action.run(`${d.id}:${status}`, () => api(`/manage/donations/${d.id}`, { method: 'PATCH', json: { status } }),
      refund ? t('Gift {ref} marked as refunded', { ref: d.txRef }) : t('Gift {ref} marked as received', { ref: d.txRef }));
    if (ok) void list.reload();
  }

  async function verify(d: Donation) {
    const ok = await action.run(`${d.id}:verify`, () => api(`/manage/donations/${d.id}/verify`, { method: 'POST' }), t('Checked gift {ref} with the payment provider', { ref: d.txRef }));
    if (ok) void list.reload();
  }
  const rowBtn = (key: string, label: string, onClick: () => void) => (
    <button className="btn-row disabled:opacity-50" disabled={!!action.pending} onClick={onClick}>
      {action.pending === key && <Spinner className="h-3 w-3" />}{label}
    </button>
  );

  const canUpdate = can('donations', 'update');
  const giftColumns: TableCol<Donation>[] = [
    {
      id: 'createdAt', header: t('Date'), meta: { className: 'whitespace-nowrap tabular-nums' },
      cell: ({ row: { original: d } }) => <><span className="block text-ink-900">{formatDate(d.createdAt)}</span><span className="text-xs text-slate-500">{formatClock(d.createdAt)}</span></>,
    },
    {
      id: 'donorName', header: t('Donor'), enableHiding: false,
      cell: ({ row: { original: d } }) => (
        <div className="flex min-w-48 items-center gap-3">
          <Avatar name={d.anonymous || !d.donorName ? '?' : d.donorName} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-ink-900">{d.anonymous ? <em className="text-slate-500">{t('Anonymous')}</em> : d.donorName ?? <span className="text-slate-400">{t('No name')}</span>}</p>
            {d.donorEmail && <p className="truncate text-xs text-slate-500">{d.donorEmail}</p>}
          </div>
        </div>
      ),
    },
    { id: 'amount', header: t('Amount'), meta: { className: 'whitespace-nowrap font-semibold text-ink-900 tabular-nums' }, cell: ({ row: { original: d } }) => formatMoney(d.amount, d.currency) },
    { id: 'campaign.title', header: t('Campaign'), meta: { className: 'min-w-40' }, cell: ({ row: { original: d } }) => d.campaign?.title ?? <span className="text-slate-500">{t('General fund')}</span> },
    { id: 'method', header: t('Method'), meta: { className: 'whitespace-nowrap' }, cell: ({ row: { original: d } }) => t(METHODS[d.method] ?? d.method.replace('_', ' ').toLowerCase()) },
    {
      id: 'status', header: t('Status'),
      cell: ({ row: { original: d } }) => <><Pill tone={GIFT_TONE[d.status] ?? 'slate'}>{statusLabel(t, d.status)}</Pill>{d.note && <p className="mt-1 max-w-48 truncate text-xs text-slate-500" title={d.note}>{d.note}</p>}</>,
    },
    { id: 'txRef', header: t('Reference'), enableSorting: false, meta: { className: 'font-mono text-xs whitespace-nowrap text-slate-500' }, cell: ({ row: { original: d } }) => <>{d.txRef}{d.receiptNumber && <div>{d.receiptNumber}</div>}</> },
    {
      id: 'actions', header: () => <span className="sr-only">{t('Actions')}</span>, enableSorting: false, enableHiding: false, meta: { className: 'w-px whitespace-nowrap text-right' },
      cell: ({ row: { original: d } }) => (
        <span className="inline-flex gap-1">
          {canUpdate && d.status === 'PENDING' && d.provider !== 'manual' && rowBtn(`${d.id}:verify`, t('Check'), () => void verify(d))}
          {canUpdate && d.status === 'PENDING' && rowBtn(`${d.id}:COMPLETED`, t('Mark received'), () => void changeStatus(d, 'COMPLETED'))}
          {canUpdate && d.status === 'COMPLETED' && rowBtn(`${d.id}:REFUNDED`, t('Refund'), () => void changeStatus(d, 'REFUNDED'))}
        </span>
      ),
    },
  ];
  const reportCols = useMemo(() => reportColumns(t), [t]);

  const tabs = [
    { value: 'list' as const, label: t('Gifts') },
    { value: 'report' as const, label: t('Campaign report') },
    ...(can('donations', 'create') ? [{ value: 'record' as const, label: t('Record offline gift') }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Donations')}
        description={t('Gifts and pledges received online and in person, by campaign.')}
        actions={<a className="btn-secondary" href={apiUrl(`/manage/donations/export.csv${qs(filters)}`)}><MIcon name="download" size={15} /> {t('Export CSV')}</a>}
      >
        <FilterChips label={t('Donations')} value={tab} onChange={setTab} options={tabs} />
      </PageHeader>

      {tab === 'list' && (
        <>
          {listData && listData.totals.length > 0 && (
            <StatRow>
              {listData.totals.map((x) => (
                <StatCard key={x.currency} icon="donations"
                  label={t('Received · {currency}', { currency: x.currency })}
                  value={formatMoney(x.amount, x.currency)}
                  hint={t(x.count === 1 ? 'From {n} gift in this view' : 'From {n} gifts in this view', { n: x.count.toLocaleString(locale) })} />
              ))}
            </StatRow>
          )}
          {list.loading && !listData && <><StatsSkeleton count={1} /><TableSkeleton columns={7} search filter dates /></>}
          {list.error && !listData && <ErrorState error={list.error} onRetry={list.reload} />}
          {listData && (
            <DataTable
              label={t('Gifts')}
              data={listData.items}
              columns={giftColumns}
              getRowId={(d) => d.id}
              serverSort={{ sorting, setSorting }}
              refreshing={list.refreshing || list.loading}
              storageKey="manage-donations"
              toolbar={
                <>
                  <SearchBox value={filters.q} onChange={(v) => set('q', v)} placeholder={t('Donor, email or reference…')} label={t('Search gifts')} />
                  <FilterChips label={t('Status')} value={filters.status} onChange={(v) => set('status', v)}
                    options={[{ value: '', label: t('All') }, ...['COMPLETED', 'PENDING', 'FAILED', 'REFUNDED'].map((st) => ({ value: st, label: statusLabel(t, st) }))]} />
                  {(campaigns?.items.length ?? 0) > 0 && (
                    <Select variant="pill" className="max-w-56" aria-label={t('Campaign')} value={filters.campaignId} onChange={(v) => set('campaignId', v)}
                      options={[{ value: '', label: t('All campaigns') }, ...(campaigns?.items ?? []).map((c) => ({ value: c.id, label: c.title }))]} />
                  )}
                  <span className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
                    <input type="date" aria-label={t('From date')} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-ink-900 hover:border-slate-300 focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10 focus:outline-none" value={filters.from} onChange={(e) => set('from', e.target.value)} />
                    {t('to')}
                    <input type="date" aria-label={t('To date')} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-ink-900 hover:border-slate-300 focus:border-brand-700 focus:ring-4 focus:ring-brand-700/10 focus:outline-none" value={filters.to} onChange={(e) => set('to', e.target.value)} />
                  </span>
                </>
              }
              empty={t('No donations match these filters.')}
              footer={listData.total > listData.pageSize ? (
                <Pagination compact page={listData.page} pageSize={listData.pageSize} total={listData.total} label={t('gifts')} onPage={(p) => setParams({ ...Object.fromEntries(params), page: String(p) })} />
              ) : undefined}
            />
          )}
        </>
      )}

      {tab === 'report' && (
        <>
          {report.loading && <TableSkeleton columns={5} />}
          {report.error && <ErrorState error={report.error} onRetry={report.reload} />}
          {report.data && <DataTable label={t('Campaign report')} data={report.data} columns={reportCols} getRowId={(r) => r.id} empty={t('No campaigns yet.')} />}
        </>
      )}

      {tab === 'record' && <RecordGift campaigns={campaigns?.items ?? []} onDone={() => setTab('list')} />}
    </div>
  );
}

function RecordGift({ campaigns, onDone }: { campaigns: { id: string; title: string }[]; onDone: () => void }) {
  const { t, locale } = useT();
  const { run, pending, error, setError, fieldErrors } = useSubmit();
  const toast = useToast();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const ok = await run(() => api('/manage/donations', {
      method: 'POST',
      json: { ...f, amount: Number(f.amount), anonymous: f.anonymous === 'on', receivedAt: f.receivedAt ? new Date(String(f.receivedAt)).toISOString() : undefined },
    }));
    if (ok) {
      toast.success(t('Gift of {amount} {currency} recorded', { amount: Number(f.amount).toLocaleString(locale), currency: String(f.currency || 'ETB') }));
      onDone();
    }
  }
  const fe = (k: string) => fieldErrors[k] && <p className="mt-1 text-xs text-red-700">{fieldErrors[k]}</p>;
  return (
    <form onSubmit={onSubmit} className="card max-w-2xl" aria-busy={pending}>
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t('Record offline gift')}</h2>
        <p className="mt-0.5 text-xs text-slate-500">{t('For cash, bank transfers and other gifts received outside the website.')}</p>
      </div>
      <fieldset disabled={pending} className="grid gap-4 p-5 sm:grid-cols-2">
        <FormAlert error={error} onDismiss={() => setError(null)} className="sm:col-span-2" />
        <div><label className="label" htmlFor="rg-amount">{t('Amount')} *</label><input id="rg-amount" name="amount" type="number" step="0.01" min="0.01" required className="input tabular-nums" placeholder="0.00" aria-invalid={!!fieldErrors.amount || undefined} />{fe('amount')}</div>
        <div><label className="label" htmlFor="rg-currency">{t('Currency')}</label><input id="rg-currency" name="currency" defaultValue="ETB" maxLength={3} className="input" placeholder="ETB" />{fe('currency')}</div>
        <div><label className="label" htmlFor="rg-method">{t('Method')}</label>
          <Select id="rg-method" name="method" options={[{ value: 'BANK_TRANSFER', label: t('Bank transfer') }, { value: 'CASH', label: t('Cash') }, { value: 'OTHER', label: t('Other') }]} /></div>
        <div><label className="label" htmlFor="rg-campaign">{t('Campaign')}</label>
          <Select id="rg-campaign" name="campaignId" options={[{ value: '', label: t('General') }, ...campaigns.map((c) => ({ value: c.id, label: c.title }))]} /></div>
        <div><label className="label" htmlFor="rg-name">{t('Donor name')}</label><input id="rg-name" name="donorName" className="input" placeholder={t('Full name (optional)')} />{fe('donorName')}</div>
        <div><label className="label" htmlFor="rg-email">{t('Donor email')}</label><input id="rg-email" name="donorEmail" type="email" className="input" placeholder="name@example.org" />{fe('donorEmail')}</div>
        <div><label className="label" htmlFor="rg-date">{t('Received on')}</label><input id="rg-date" name="receivedAt" type="date" className="input" />{fe('receivedAt')}</div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" name="anonymous" /> {t('Anonymous')}</label>
        <div className="sm:col-span-2"><label className="label" htmlFor="rg-note">{t('Note')}</label><input id="rg-note" name="note" className="input" placeholder={t('Bank reference, receipt number, etc.')} />{fe('note')}</div>
        <div className="flex justify-end border-t border-slate-100 pt-4 sm:col-span-2">
          <SubmitButton className="btn-primary w-full sm:w-auto" pending={pending} pendingLabel={t('Recording…')}>{t('Record gift')}</SubmitButton>
        </div>
      </fieldset>
    </form>
  );
}
