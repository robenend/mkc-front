import { ReachCell } from './Reach';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ErrorState, Pagination } from '../../components/ui';
import { DataTable, TableCol, useSortParam } from '../../components/DataTable';
import { FilterChips, Pill, PillTone, SearchBox, TitleCell } from './cells';
import { api, ApiError, Page, qs, useApi, useLastDefined } from '../../lib/api';
import { Resource, useAuth } from '../../lib/auth';
import { Field, FieldGroups, Toggle, useFormState } from './fields';
import { BackButton, MIcon, usePageTitle } from './ManageLayout';
import { ReviewBanner, useNotifications } from './Notifications';
import { FormAlert, Spinner, SubmitButton, useToast } from '../../components/feedback';
import { formatDateTime } from '../../lib/format';
import { TFn, translate, useT } from '../../lib/i18n';
import { useConfirm } from './confirm';
import { LangTab, TranslationTabs } from './Translations';
import { EmptyState, PageHeader } from './kit';
import { ResourceFormSkeleton, ResourceListSkeleton } from './skeletons';

export interface Column {
  /** Header text in English; translated when shown. */
  label: string;
  /** Cell content. `t` translates fixed text in the cell (e.g. pill labels); never translate the record's own data. */
  render: (item: any, t: TFn) => ReactNode;
  /** Server field to sort by when the header is clicked (see `sortable` in the API's resources.ts). */
  sort?: string;
  /** Classes for the cells, e.g. 'whitespace-nowrap'. */
  className?: string;
}

export interface ResourceDef {
  /** API path under /manage and route segment. */
  path: string;
  resource: Resource;
  /** List title, in English (translated when shown), e.g. "Sermons". */
  title: string;
  /** One item, capitalised, in English, e.g. "Sermon". */
  singular: string;
  /**
   * Several items in lower case, in English, e.g. "sermons". Used in whole phrases such as "Search {items}…"
   * and "No {items} yet.". Defaults to an English plural of `singular`.
   */
  plural?: string;
  fields: Field[];
  columns: Column[];
  /** Public URL of an item, for "View on site". */
  publicUrl?: (item: any) => string | null;
  hasStatus?: boolean;
  branchField?: boolean;
  defaults?: Record<string, any>;
  /** Convert a loaded record into form values. */
  toForm?: (item: any) => Record<string, any>;
  /** Page shown instead of the form to people who may view but not edit. */
  readView?: (item: any) => ReactNode;
  /** Extra filter chips on the list (sent as ?<key>=value). Label and option labels are in English and translated when shown. */
  filter?: { key: string; label: string; options: { value: string; label: string }[] };
  /** Extra cards in the editor's side column for a saved item. */
  aside?: (item: any) => ReactNode;
  /**
   * Runs after a new record is saved, with the page's query string. Returns where to go next
   * (e.g. back to the class the person was registered for), or null for the record's own page.
   */
  afterCreate?: (saved: any, params: URLSearchParams) => Promise<string | null>;
  /** A note above a new record's form, from the query string (e.g. "will be added to class X"). */
  createNote?: (params: URLSearchParams) => ReactNode;
}

/** Status names in English; translate with t() where shown. */
export const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft', IN_REVIEW: 'In review', SCHEDULED: 'Scheduled', PUBLISHED: 'Published', ARCHIVED: 'Archived',
};
const STATUS_TONES: Record<string, PillTone> = {
  DRAFT: 'slate', IN_REVIEW: 'amber', SCHEDULED: 'blue', PUBLISHED: 'green', ARCHIVED: 'slate',
};

const STATUS_HELP: Record<string, string> = {
  DRAFT: 'Only visible to staff.',
  IN_REVIEW: 'Waiting for an administrator to publish.',
  SCHEDULED: 'Goes live automatically on the publish date.',
  PUBLISHED: 'Live on the website.',
  ARCHIVED: 'Hidden from the website, kept for your records.',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useT();
  return <Pill tone={STATUS_TONES[status] ?? 'slate'}>{STATUS_LABELS[status] ? t(STATUS_LABELS[status]) : status}</Pill>;
}

/** English plural of a word, for defs without an explicit `plural`. */
function englishPlural(word: string) {
  return /[^aeiou]y$/.test(word) ? word.slice(0, -1) + 'ies' : /(ch|sh|s|x)$/.test(word) ? word + 'es' : word + 's';
}

/** Translated names of one item / several items of a resource, for use inside phrases. */
export function itemNames(def: ResourceDef, t: TFn) {
  const one = def.singular.toLowerCase();
  return { Item: t(def.singular), item: t(one), items: t(def.plural ?? englishPlural(one)) };
}

/**
 * A resource's list page: title row, search and filters, sortable table and pager.
 * `embedded`: shown as one section of a larger page (e.g. Taxonomy), with an h2 instead of the page title.
 */
export function ResourceList({ def, embedded = false }: { def: ResourceDef; embedded?: boolean }) {
  const { can } = useAuth();
  const { t } = useT();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const extra = def.filter ? params.get(def.filter.key) ?? '' : '';
  const page = Number(params.get('page') ?? 1);
  const { sorting, setSorting, query: sortQuery } = useSortParam();
  const { data: fresh, error, loading, refreshing, reload } = useApi<Page<any>>(`/manage/${def.path}${qs({ q, status, page, ...sortQuery, ...(def.filter ? { [def.filter.key]: extra } : {}) })}`);
  const data = useLastDefined(fresh);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    next.delete('page');
    setParams(next, { replace: true });
  };
  const columns = useMemo<TableCol<any>[]>(() => [
    ...def.columns.map((c, i): TableCol<any> => ({
      id: c.sort ?? `c${i}`,
      header: t(c.label),
      cell: ({ row }) => {
        const content = c.render(row.original, t);
        return i === 0 && typeof content !== 'object'
          ? <TitleCell to={`/manage/${def.path}/${row.original.id}`} title={content} />
          : content;
      },
      enableSorting: !!c.sort,
      enableHiding: i !== 0,
      meta: { className: c.className },
    })),
    {
      id: 'actions',
      header: () => <span className="sr-only">{t('Actions')}</span>,
      enableSorting: false,
      enableHiding: false,
      meta: { className: 'w-px text-right' },
      cell: ({ row }) => {
        const label = can(def.resource, 'update') ? t('Edit') : t('View');
        return (
          <Link to={`/manage/${def.path}/${row.original.id}`} aria-label={label} title={label}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-brand-700/30 focus-visible:outline-none sm:opacity-0 sm:group-hover/row:opacity-100 sm:group-focus-within/row:opacity-100 sm:focus:opacity-100">
            <MIcon name="right" size={16} />
          </Link>
        );
      },
    },
  ], [def, can, t]);
  const names = itemNames(def, t);
  const filtered = !!(q || status || extra);
  const count = data
    ? filtered
      ? t(data.total === 1 ? '{n} {item} matches your filters' : '{n} {items} match your filters', { n: data.total, ...names })
      : t(data.total === 1 ? '{n} {item}' : '{n} {items}', { n: data.total, ...names })
    : '\u00a0';
  const createButton = can(def.resource, 'create') && (
    <Link to={`/manage/${def.path}/new`} className={embedded ? 'btn-secondary !px-3.5 !py-2 text-sm' : 'btn-primary'}>
      <MIcon name="plus" size={16} /> {t('New {item}', names)}
    </Link>
  );

  return (
    <section className="space-y-4" aria-label={embedded ? t(def.title) : undefined}>
      {embedded ? (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-ink-900">{t(def.title)}</h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">{count}</p>
          </div>
          {createButton}
        </div>
      ) : (
        <PageHeader title={t(def.title)} description={<span className="tabular-nums">{count}</span>} actions={createButton || undefined} />
      )}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {loading && !data && <ResourceListSkeleton path={def.path} />}
      {data && (
        <DataTable
          label={t(def.title)}
          data={data.items}
          columns={columns}
          getRowId={(r) => r.id}
          serverSort={{ sorting, setSorting }}
          rowHref={(r) => `/manage/${def.path}/${r.id}`}
          refreshing={refreshing || loading}
          storageKey={`manage-${def.path}`}
          toolbar={
            <>
              <SearchBox value={q} onChange={(v) => set('q', v)} placeholder={t('Search {items}…', names)} label={t('Search {items}', names)} />
              {def.hasStatus && (
                <FilterChips label={t('Status')} value={status} onChange={(v) => set('status', v)}
                  options={[{ value: '', label: t('All') }, ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label: t(label) }))]} />
              )}
              {def.filter && (
                <FilterChips label={t(def.filter.label)} value={extra} onChange={(v) => set(def.filter!.key, v)}
                  options={[{ value: '', label: t('All') }, ...def.filter.options.map((o) => ({ value: o.value, label: t(o.label) }))]} />
              )}
            </>
          }
          empty={filtered ? (
            <EmptyState icon="search" title={t('No {items} match your filters.', names)} text={t('Try a different search or clear the filters.')}
              action={<button type="button" className="btn-secondary !px-3.5 !py-2 text-sm" onClick={() => setParams({}, { replace: true })}>{t('Clear filters')}</button>} />
          ) : (
            <EmptyState icon="inbox" title={t('No {items} yet.', names)}
              text={can(def.resource, 'create') ? t('Items you add will be listed here.') : undefined}
              action={can(def.resource, 'create') ? <Link to={`/manage/${def.path}/new`} className="btn-primary !px-3.5 !py-2 text-sm"><MIcon name="plus" size={15} /> {t('New {item}', names)}</Link> : undefined} />
          )}
          footer={data.total > data.pageSize ? (
            <Pagination compact page={data.page} pageSize={data.pageSize} total={data.total} label={names.items}
              onPage={(p) => { const n = new URLSearchParams(params); n.set('page', String(p)); setParams(n); }} />
          ) : undefined}
        />
      )}
    </section>
  );
}

function fieldDefaults(fields: Field[]) {
  return Object.fromEntries(
    fields.map((f) => [f.name, f.type === 'checkbox' ? false : f.type === 'relations' || f.type === 'schedule' || f.type === 'gallery' ? [] : f.type === 'social' ? {} : null]),
  );
}

/** Content whose view count can be shown to visitors, with its name in the visit counts. */
const SHOWS_VIEWS: Record<string, string> = { sermons: 'Sermon', news: 'NewsPost', events: 'Event' };

export function ResourceEdit({ def }: { def: ResourceDef }) {
  const { id } = useParams();
  const { can } = useAuth();
  const isNew = id === 'new';
  const { data, error, loading } = useApi<any>(isNew ? null : `/manage/${def.path}/${id}`);
  if (!isNew && loading) return <ResourceFormSkeleton path={def.path} />;
  if (!isNew && (error || !data)) return <ErrorState error={error} />;
  if (!isNew && def.readView && !can(def.resource, 'update')) return <>{def.readView(data)}</>;
  return <ResourceForm key={data?.id ?? 'new'} def={def} item={isNew ? null : data} />;
}

function ResourceForm({ def, item }: { def: ResourceDef; item: any | null }) {
  const { can, me } = useAuth();
  const { t } = useT();
  const names = itemNames(def, t);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initial = item
    ? { ...fieldDefaults(def.fields), ...(def.toForm ? def.toForm(item) : item) }
    : { ...fieldDefaults(def.fields), ...(def.defaults ?? {}), ...(me?.branchScoped && def.branchField ? { branchId: me.branchIds[0] } : {}) };
  if (def.hasStatus && !initial.status) initial.status = 'DRAFT';
  const { values, setValue } = useFormState(initial);
  // Compared with the last saved values to show "Unsaved changes" and warn before leaving the page.
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial));
  const dirty = JSON.stringify(values) !== savedJson;
  /** Status as last saved (not the unsaved radio choice). */
  const savedStatus = useMemo(() => (JSON.parse(savedJson) as Record<string, any>).status, [savedJson]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const [langTab, setLangTab] = useState<LangTab>('original');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  // Which action is running ('save', a status, or 'delete'). The ref blocks double clicks before React re-renders.
  const [busy, setBusyState] = useState<string | null>(null);
  const busyRef = useRef(false);
  const setBusy = (v: string | null) => { busyRef.current = !!v; setBusyState(v); };
  const toast = useToast();
  const confirm = useConfirm();
  const notifications = useNotifications();
  const canEdit = can(def.resource, item ? 'update' : 'create');
  const canPublish = can(def.resource, 'publish');
  const lockedPublished = def.hasStatus && item && ['PUBLISHED', 'SCHEDULED', 'ARCHIVED'].includes(item.status) && !canPublish;

  useEffect(() => {
    if (message?.kind === 'ok') {
      const timer = setTimeout(() => setMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const payload = () => {
    const out: Record<string, any> = {};
    for (const f of def.fields) if (!f.readOnly && (!f.when || f.when(values))) out[f.name] = values[f.name];
    if (def.hasStatus) {
      out.status = values.status;
      out.publishAt = values.publishAt;
      out.featured = values.featured;
      if (SHOWS_VIEWS[def.path]) out.showViews = !!values.showViews;
    }
    return out;
  };

  async function save(statusOverride?: string) {
    if (busyRef.current) return;
    setBusy(statusOverride ?? 'save');
    setErrors({});
    setMessage(null);
    const body = payload();
    if (statusOverride) body.status = statusOverride;
    try {
      const saved = await api<any>(`/manage/${def.path}${item ? `/${item.id}` : ''}`, { method: item ? 'PATCH' : 'POST', json: body });
      const what = statusOverride === 'PUBLISHED' ? 'Published: {name}' : statusOverride === 'IN_REVIEW' ? 'Submitted for review: {name}' : 'Saved: {name}';
      toast.success(translate(what, { name: saved?.title ?? saved?.name ?? saved?.fullName ?? names.Item }));
      setSavedJson(JSON.stringify(statusOverride ? { ...values, status: statusOverride } : values));
      if (statusOverride) void notifications.refresh();
      if (!item) {
        let next: string | null = null;
        try {
          next = def.afterCreate ? await def.afterCreate(saved, params) : null;
        } catch (err) {
          toast.error(err, translate('Saved, but the next step failed.'));
        }
        navigate(next ?? `/manage/${def.path}/${saved.id}`, { replace: true });
      }
      else if (statusOverride) setValue('status', statusOverride);
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(Object.fromEntries(e.issues.map((i) => [i.path.split('.')[0], i.message])));
        setMessage({ kind: 'error', text: e.issues.length ? translate('Please correct the highlighted fields below.') : e.message });
      } else setMessage({ kind: 'error', text: translate('Could not save. Please try again.') });
    } finally {
      setBusy(null);
    }
  }

  /** Reviewer sends an item back to draft with a note (saving any edits first). */
  async function sendBack(note: string) {
    if (busyRef.current || !item) return;
    setBusy('return');
    try {
      if (dirty) {
        const body = payload();
        body.status = 'IN_REVIEW';
        await api(`/manage/${def.path}/${item.id}`, { method: 'PATCH', json: body });
      }
      await api(`/manage/${def.path}/${item.id}/review`, { method: 'POST', json: { decision: 'return', note } });
      toast.success(translate('Sent back to the author'));
      setSavedJson(JSON.stringify({ ...values, status: 'DRAFT' }));
      setValue('status', 'DRAFT');
      void notifications.refresh();
    } catch (e) {
      toast.error(e, translate('Could not send it back.'));
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (busyRef.current || !item) return;
    const yes = await confirm({
      title: t('Delete this {item}?', names),
      subject: item.title || item.name || item.fullName,
      message: t('This cannot be undone.'),
      confirmLabel: t('Delete {item}', names),
      danger: true,
    });
    if (!yes) return;
    setBusy('delete');
    try {
      await api(`/manage/${def.path}/${item.id}`, { method: 'DELETE' });
      toast.success(translate('{Item} deleted', names));
      navigate(`/manage/${def.path}`);
    } catch (e) {
      toast.error(e, translate('Could not delete.'));
    } finally {
      setBusy(null);
    }
  }

  const statusOptions = canPublish ? Object.keys(STATUS_LABELS) : ['DRAFT', 'IN_REVIEW'];
  const publicUrl = item && def.publicUrl?.(item);
  const locked = !canEdit || !!lockedPublished;
  const heading = item ? (values.title || values.name || values.fullName || item.title || item.name || item.fullName) : t('New {item}', names);
  usePageTitle(item ? String(item.title || item.name || item.fullName || '') || undefined : t('New {item}', names));

  // The side column is only there when it has something to say; otherwise the form takes the full width
  // and the record's dates and actions go in a strip under it.
  const hasSide = !!def.hasStatus || (!!item && !!def.aside);
  const recordInfo = item && (
    <div className={hasSide ? 'card' : 'flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-slate-200 px-5 py-4 sm:px-6'}>
      <dl className={`text-[0.8125rem] ${hasSide ? 'space-y-2.5 px-5 py-4' : 'flex flex-wrap gap-x-8 gap-y-1'}`}>
        {([['Last updated', item.updatedAt ?? item.createdAt], ['Created', item.createdAt]] as const).map(([label, at]) => at && (
          <div key={label} className={`flex items-baseline ${hasSide ? 'justify-between gap-3' : 'gap-2'}`}>
            <dt className="text-slate-500">{t(label)}</dt>
            <dd className="font-medium text-ink-900 tabular-nums">{formatDateTime(at)}</dd>
          </div>
        ))}
      </dl>
      {(can('audit') || can(def.resource, 'delete')) && (
        <div className={`flex flex-wrap gap-2 ${hasSide ? 'px-5 pb-5 [&>*]:grow' : ''}`}>
          {can('audit') && <Link className="btn-secondary text-sm whitespace-nowrap" to={`/manage/audit?entityId=${item.id}`}><MIcon name="clock" size={15} /> {t('History')}</Link>}
          {can(def.resource, 'delete') && (
            <button type="button" disabled={!!busy} className="btn whitespace-nowrap border border-red-200 bg-red-50 text-sm text-red-700 hover:border-red-300 hover:bg-red-100" onClick={() => void remove()}>
              {busy === 'delete' ? <Spinner /> : <MIcon name="trash" size={15} />} {busy === 'delete' ? t('Deleting…') : t('Delete {item}', names)}
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(); }} aria-busy={!!busy}>
      {/* Title row: stays under the top bar while scrolling, so Save is always in reach. */}
      <div className="sticky top-20 z-20 rounded-t-2xl border-b border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-4 sm:pr-6">
          <div className="flex min-w-0 items-center gap-3">
            <BackButton to={`/manage/${def.path}`} label={t(def.title)} />
            <div className="flex min-w-0 items-center gap-2.5">
              <h1 className="truncate !text-xl sm:!text-2xl">{heading}</h1>
              {def.hasStatus && item && <StatusBadge status={values.status} />}
              {dirty && !busy && <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200"><span className="h-1.5 w-1.5 rounded-full bg-current" />{t('Unsaved changes')}</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {publicUrl && <a href={publicUrl} target="_blank" rel="noreferrer" className="btn-secondary !px-3.5 !py-2 text-sm"><MIcon name="external" size={14} /> <span className="hidden sm:inline">{t('View on site')}</span></a>}
            {!locked && langTab === 'original' && (
              <SubmitButton className="btn-primary !px-4 !py-2 text-sm" pending={busy === 'save'} disabled={!!busy} pendingLabel={t('Saving…')}>
                <MIcon name="save" size={15} /> {item ? t('Save changes') : t('Create {item}', names)}
              </SubmitButton>
            )}
          </div>
        </div>
      </div>

      {item && (
        <TranslationTabs path={def.path} id={item.id} fields={def.fields} tab={langTab} onTab={setLangTab} version={savedJson} editable={canEdit}
          mayShow={canPublish || !(item.published || ['PUBLISHED', 'SCHEDULED', 'ARCHIVED'].includes(savedStatus))} />
      )}

      <div hidden={langTab !== 'original'}>
      <div className="space-y-3 px-5 pt-5 empty:hidden sm:px-6">
      {message?.kind === 'error' && <FormAlert error={message.text} onDismiss={() => setMessage(null)} />}
      {!item && def.createNote?.(params)}
      {def.hasStatus && item && savedStatus === 'IN_REVIEW' && (
        <ReviewBanner path={def.path} id={item.id} canPublish={canPublish} busy={busy} onApprove={() => void save('PUBLISHED')} onReturn={sendBack} />
      )}
      {lockedPublished && (
        <p className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><MIcon name="info" size={16} /> {t('This item is published. Only someone with publishing rights can change it.')}</p>
      )}

      </div>

      <div className={hasSide ? 'split' : ''}>
        <fieldset disabled={locked || !!busy} className="min-w-0">
          <FieldGroups wide={!hasSide} first={def.publicUrl ? undefined : { title: 'Details', icon: 'file' }} fields={def.fields} values={values} setValue={setValue} errors={errors} />
        </fieldset>

        {hasSide && <aside className="side"><div className="stack">
          {def.hasStatus && (
            <fieldset disabled={locked || !!busy} className="card overflow-hidden">
              <legend className="sr-only">{t('Publishing')}</legend>
              <div className="flex items-center gap-3 px-5 pt-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><MIcon name="send" size={15} /></span>
                <div>
                  <h2 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t('Publishing')}</h2>
                  <p className="text-xs text-slate-500">{t('Who can see this, and when.')}</p>
                </div>
              </div>
              <div className="space-y-5 p-5">
                <div role="radiogroup" aria-label={t('Status')} className="-mx-3 space-y-0.5">
                  {statusOptions.map((st) => (
                    <label key={st} className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2 transition-colors ${values.status === st ? 'bg-brand-50' : 'hover:bg-slate-50'}`}>
                      <input type="radio" name="status" className="mt-0.5" checked={values.status === st} onChange={() => setValue('status', st)} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-ink-900">{t(STATUS_LABELS[st])}</span>
                        <span className="block text-xs text-slate-500">{t(STATUS_HELP[st])}</span>
                      </span>
                    </label>
                  ))}
                  {!canPublish && <p className="pt-1 text-xs text-slate-500">{t('Submit for review when ready. An administrator will publish it.')}</p>}
                </div>
                {canPublish && (values.status === 'SCHEDULED' || values.publishAt) && (
                  <div>
                    <label className="label" htmlFor="f-publishAt">{t('Publish date')}</label>
                    <input id="f-publishAt" type="datetime-local" className="input"
                      value={values.publishAt ? new Date(new Date(values.publishAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''}
                      onChange={(e) => setValue('publishAt', e.target.value ? new Date(e.target.value).toISOString() : null)} />
                    <p className="mt-1 text-xs text-slate-500">{t('Hidden from the public until this time.')}</p>
                  </div>
                )}
                <Toggle id="f-featured" checked={!!values.featured} onChange={(v) => setValue('featured', v)} label={t('Featured')} description={t('Highlighted at the top of lists.')} />
                {SHOWS_VIEWS[def.path] && <Toggle id="f-showViews" checked={!!values.showViews} onChange={(v) => setValue('showViews', v)} label={t('Show the number of views')} description={<>{t('Visitors see how many times it was opened. You always see it, here and under Reach.')}{item && <span className="mt-1 block font-semibold text-ink-900">{t('People reached')}: <ReachCell entity={SHOWS_VIEWS[def.path]} id={item.id} /></span>}</>} />}
                {!canPublish && values.status === 'DRAFT' && item && (
                  <SubmitButton type="button" className="btn-secondary w-full" pending={busy === 'IN_REVIEW'} pendingLabel={t('Submitting…')} onClick={() => void save('IN_REVIEW')}>{t('Submit for review')}</SubmitButton>
                )}
                {canPublish && values.status !== 'PUBLISHED' && (
                  <SubmitButton type="button" className="btn w-full bg-emerald-600 text-white hover:bg-emerald-700" pending={busy === 'PUBLISHED'} pendingLabel={t('Publishing…')} onClick={() => void save('PUBLISHED')}>
                    <MIcon name="send" size={15} /> {t('Save and publish now')}
                  </SubmitButton>
                )}
              </div>
            </fieldset>
          )}
          {item && def.aside?.(item)}
          {recordInfo}
        </div></aside>}
      </div>
      {!hasSide && recordInfo}
      </div>
    </form>
  );
}
