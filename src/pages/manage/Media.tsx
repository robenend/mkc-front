import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { ErrorState, Pagination } from '../../components/ui';
import { DataTable, TableCol, useSortParam } from '../../components/DataTable';
import { api, Page, qs, useApi, useLastDefined } from '../../lib/api';
import { Spinner, SubmitButton, useAction, useToast } from '../../components/feedback';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/format';
import { extOf, formatBytes, KIND_STYLE, kindOf, MediaItem, MediaThumb, UploadForm } from './MediaPicker';
import { Select } from '../../components/Select';
import { useUploads } from '../../lib/uploads';
import { useConfirm } from './confirm';
import { MIcon } from './ManageLayout';
import { Dash, FilterChips, Pill, SearchBox } from './cells';
import { PdfViewer } from './PdfView';
import { TFn, useT } from '../../lib/i18n';
import { EmptyState, PageHeader } from './kit';
import { MediaSkeleton } from './skeletons';

/** "Image · PNG", or just "PDF" when the two would repeat. */
const typeLabel = (m: MediaItem, t: TFn) => {
  const label = KIND_STYLE[kindOf(m.mimeType)].label;
  return extOf(m) === label.toUpperCase() ? t(label) : `${t(label)} · ${extOf(m)}`;
};

const TYPES = [
  { value: '', label: 'All files' },
  { value: 'image', label: 'Images' },
  { value: 'application', label: 'Documents' },
  { value: 'audio', label: 'Audio' },
  { value: 'video', label: 'Video' },
];

export default function Media() {
  const { t } = useT();
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const kind = params.get('kind') ?? '';
  const folder = params.get('folder') ?? '';
  const page = Number(params.get('page') ?? 1);
  const [view, setView] = useState<'grid' | 'list'>(() => (localStorage.getItem('media-view') === 'list' ? 'list' : 'grid'));
  useEffect(() => localStorage.setItem('media-view', view), [view]);
  const { sorting, setSorting, query: sortQuery } = useSortParam();
  const { data: fresh, error, loading, refreshing, reload } = useApi<Page<MediaItem> & { folders: string[] }>(`/manage/media${qs({ q, folder, kind, page, pageSize: 30, ...sortQuery })}`);
  const data = useLastDefined(fresh);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  // Show new files as soon as their upload finishes, also when it was started on another page.
  const { completed } = useUploads();
  const seen = useRef(completed);
  useEffect(() => {
    if (seen.current !== completed) { seen.current = completed; void reload(); }
  }, [completed, reload]);
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(params);
    v ? n.set(k, v) : n.delete(k);
    n.delete('page');
    setParams(n, { replace: true });
  };
  const items = data?.items ?? [];
  const previewIndex = items.findIndex((m) => m.id === previewId);

  const columns = useMemo<TableCol<MediaItem>[]>(() => [
    {
      id: 'filename', header: t('File'), enableHiding: false,
      cell: ({ row: { original: m } }) => (
        <button type="button" onClick={() => setPreviewId(m.id)} className="flex min-w-64 items-center gap-3 text-left">
          <MediaThumb m={m} className="h-11 w-11 shrink-0 rounded-lg ring-1 ring-slate-200 [&_span]:hidden [&_svg]:h-5 [&_svg]:w-5" />
          <span className="min-w-0">
            <span className="block truncate font-semibold text-ink-900 hover:text-brand-700">{m.filename}</span>
            {m.alt && <span className="block truncate text-xs text-slate-500">{m.alt}</span>}
          </span>
        </button>
      ),
    },
    { id: 'mimeType', header: t('Type'), cell: ({ row: { original: m } }) => { const st = KIND_STYLE[kindOf(m.mimeType)]; return <Pill tone={st.tone} dot={false}>{typeLabel(m, t)}</Pill>; } },
    { id: 'size', header: t('Size'), meta: { className: 'whitespace-nowrap tabular-nums text-slate-500' }, cell: ({ row: { original: m } }) => formatBytes(m.size) },
    { id: 'folder', header: t('Folder'), cell: ({ row: { original: m } }) => m.folder ?? <Dash /> },
    { id: 'createdAt', header: t('Uploaded'), meta: { className: 'whitespace-nowrap tabular-nums text-slate-500' }, cell: ({ row: { original: m } }) => formatDate(m.createdAt) },
    {
      id: 'actions', header: () => <span className="sr-only">{t('Actions')}</span>, enableSorting: false, enableHiding: false, meta: { className: 'w-px text-right' },
      cell: ({ row: { original: m } }) => <button type="button" className="btn-row" onClick={() => setPreviewId(m.id)}><MIcon name="eye" size={13} /> {t('Preview')}</button>,
    },
  ], [t]);

  const toolbar = (
    <>
      <SearchBox value={q} onChange={(v) => set('q', v)} placeholder={t('Search by name or description…')} label={t('Search files')} />
      <FilterChips label={t('File type')} value={kind} onChange={(v) => set('kind', v)} options={TYPES.map((o) => ({ ...o, label: t(o.label) }))} />
      {data && data.folders.length > 0 && (
        <Select variant="pill" className="max-w-48" aria-label={t('Folder')} value={folder} onChange={(v) => set('folder', v)}
          options={[{ value: '', label: t('All folders') }, ...data.folders.map((f) => ({ value: f, label: f }))]} />
      )}
    </>
  );
  const viewToggle = (
    <div role="radiogroup" aria-label={t('View')} className="flex shrink-0 rounded-lg border border-slate-200 bg-white p-0.5">
      {(['grid', 'list'] as const).map((v) => (
        <button key={v} type="button" role="radio" aria-checked={view === v} aria-label={v === 'grid' ? t('Grid view') : t('List view')} title={v === 'grid' ? t('Grid view') : t('List view')} onClick={() => setView(v)}
          className={`rounded-md p-1.5 transition-colors ${view === v ? 'bg-ink-900 text-white' : 'text-slate-500 hover:text-ink-900'}`}>
          <MIcon name={v} size={15} />
        </button>
      ))}
    </div>
  );
  const pager = data && data.total > data.pageSize && (
    <Pagination compact page={data.page} pageSize={data.pageSize} total={data.total} label={t('files')}
      onPage={(p) => { const n = new URLSearchParams(params); n.set('page', String(p)); setParams(n); }} />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Media library')}
        description={data ? t(data.total === 1 ? '{n} file · images, PDFs, audio and video' : '{n} files · images, PDFs, audio and video', { n: data.total }) : t('Images, PDFs, audio and video')}
        actions={can('media', 'create') && (
          <button type="button" className="btn-primary" onClick={() => setShowUpload((v) => !v)} aria-expanded={showUpload}>
            <MIcon name={showUpload ? 'x' : 'upload'} size={16} /> {showUpload ? t('Close upload') : t('Upload files')}
          </button>
        )}
      />
      {showUpload && can('media', 'create') && <UploadForm onStart={() => {}} />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {loading && !data && <MediaSkeleton view={view} />}

      {data && view === 'list' && (
        <DataTable label="Media files" data={items} columns={columns} getRowId={(m) => m.id} serverSort={{ sorting, setSorting }} refreshing={refreshing || loading}
          storageKey="manage-media" toolbar={<>{toolbar}<span className="ml-auto">{viewToggle}</span></>} empty={t('No files match.')} footer={pager || undefined} />
      )}

      {data && view === 'grid' && (
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/50 px-4 py-3">{toolbar}<span className="ml-auto">{viewToggle}</span></div>
          <div className="relative p-4">
            {(refreshing || loading) && <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-brand-50"><div className="h-full w-1/3 animate-[upload_1.2s_ease-in-out_infinite] bg-brand-700" /></div>}
            {items.length === 0 ? (
              <EmptyState icon="media"
                title={q || kind || folder ? t('No files match your filters.') : t('No files yet')}
                text={q || kind || folder ? undefined : t('Upload your first image or PDF.')} />
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-6">
                {items.map((m) => {
                  const k = kindOf(m.mimeType);
                  return (
                    <li key={m.id}>
                      <button type="button" onClick={() => setPreviewId(m.id)}
                        className="group w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-brand-700/40 hover:shadow-md hover:shadow-ink-900/5 focus-visible:ring-4 focus-visible:ring-brand-700/20">
                        <div className="relative">
                          <MediaThumb m={m} className="aspect-square w-full" />
                          <span className="absolute inset-0 flex items-center justify-center bg-ink-950/0 opacity-0 transition group-hover:bg-ink-950/35 group-hover:opacity-100">
                            <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-ink-900 shadow"><MIcon name="eye" size={14} /> {t('Preview')}</span>
                          </span>
                          {k !== 'image' && <span className="absolute top-2 left-2"><Pill tone={KIND_STYLE[k].tone} dot={false}>{t(KIND_STYLE[k].label)}</Pill></span>}
                        </div>
                        <div className="px-3 py-2.5">
                          <p className="truncate text-sm font-medium text-ink-900" title={m.filename}>{m.filename}</p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">{formatBytes(m.size)} · {formatDate(m.createdAt)}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {pager && <div className="border-t border-slate-100 px-4 py-3">{pager}</div>}
        </div>
      )}

      {previewIndex >= 0 && (
        <MediaPreview
          key={items[previewIndex].id}
          m={items[previewIndex]}
          position={{ index: previewIndex, total: items.length }}
          onPrev={previewIndex > 0 ? () => setPreviewId(items[previewIndex - 1].id) : undefined}
          onNext={previewIndex < items.length - 1 ? () => setPreviewId(items[previewIndex + 1].id) : undefined}
          onClose={() => setPreviewId(null)}
          onChanged={() => void reload()}
          onDeleted={() => { setPreviewId(null); void reload(); }}
        />
      )}
    </div>
  );
}

/**
 * Full-screen viewer: images (with zoom), PDFs (in the browser's PDF viewer), audio and video, with
 * the file's details beside it. ←/→ move between files, Escape closes.
 */
function MediaPreview({ m, position, onPrev, onNext, onClose, onChanged, onDeleted }: {
  m: MediaItem; position: { index: number; total: number };
  onPrev?: () => void; onNext?: () => void; onClose: () => void; onChanged: () => void; onDeleted: () => void;
}) {
  const { t } = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const kind = kindOf(m.mimeType);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input,textarea,select,[contenteditable]');
      if (typing) return;
      if (e.key === 'ArrowLeft' && onPrev) { e.preventDefault(); onPrev(); }
      if (e.key === 'ArrowRight' && onNext) { e.preventDefault(); onNext(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onPrev, onNext]);

  const zoomBy = (f: number) => setZoom((z) => Math.min(4, Math.max(0.25, (z === 'fit' ? 1 : z) * f)));
  const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-30';

  return (
    <dialog ref={ref} onClose={onClose} aria-label={t('Preview: {name}', { name: m.filename })}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-ink-950/85 backdrop:backdrop-blur-sm">
      <div className="flex h-full flex-col lg:flex-row">
        {/* Viewer */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-2 px-4 py-3 text-white">
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${KIND_STYLE[kind].tile}`}><MIcon name={KIND_STYLE[kind].icon} size={16} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{m.filename}</p>
              <p className="text-xs text-white/60 tabular-nums">{t('{n} of {total}', { n: position.index + 1, total: position.total })}{dims ? ` · ${dims.w} × ${dims.h}px` : ''}</p>
            </div>
            {kind === 'image' && (
              <div className="hidden items-center gap-1 rounded-full bg-white/10 px-1 sm:flex">
                <button type="button" className={iconBtn} onClick={() => zoomBy(1 / 1.25)} aria-label={t('Zoom out')}><MIcon name="zoomOut" size={17} /></button>
                <button type="button" className="min-w-14 rounded-full px-2 py-1 text-xs font-semibold text-white/90 hover:bg-white/10" onClick={() => setZoom((z) => (z === 'fit' ? 1 : 'fit'))}>
                  {zoom === 'fit' ? t('Fit') : `${Math.round(zoom * 100)}%`}
                </button>
                <button type="button" className={iconBtn} onClick={() => zoomBy(1.25)} aria-label={t('Zoom in')}><MIcon name="zoomIn" size={17} /></button>
              </div>
            )}
            <a href={m.url} target="_blank" rel="noreferrer" className={iconBtn} aria-label={t('Open in a new tab')} title={t('Open in a new tab')}><MIcon name="external" size={17} /></a>
            <button type="button" className={iconBtn} onClick={() => ref.current?.close()} aria-label={t('Close preview')} title={t('Close (Esc)')}><MIcon name="x" size={20} /></button>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-16">
            {kind === 'image' && (
              <div className={`h-full w-full ${zoom === 'fit' ? 'flex items-center justify-center' : 'overflow-auto'}`}>
                <img src={m.url} alt={m.alt ?? ''} onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                  onClick={() => setZoom((z) => (z === 'fit' ? 1 : 'fit'))}
                  style={zoom === 'fit' ? undefined : { width: dims ? dims.w * zoom : undefined, maxWidth: 'none' }}
                  className={`rounded-lg shadow-2xl ${zoom === 'fit' ? 'max-h-full max-w-full cursor-zoom-in object-contain' : 'mx-auto cursor-zoom-out'}`} />
              </div>
            )}
            {kind === 'pdf' && <div className="h-full w-full max-w-5xl"><PdfViewer url={m.url} title={m.filename} /></div>}
            {kind === 'video' && <video src={m.url} controls autoPlay={false} className="max-h-full max-w-full rounded-xl bg-black shadow-2xl" />}
            {kind === 'audio' && (
              <div className="w-full max-w-lg rounded-xl bg-white p-6 sm:p-8 text-center shadow-2xl">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><MIcon name="music" size={36} /></span>
                <p className="mt-4 truncate font-semibold text-ink-900">{m.filename}</p>
                <audio src={m.url} controls className="mt-5 w-full" />
              </div>
            )}
            {kind === 'file' && (
              <div className="rounded-xl bg-white p-6 text-center shadow-2xl sm:p-8">
                <MediaThumb m={m} className="mx-auto h-24 w-24 rounded-lg" />
                <p className="mt-4 text-sm text-slate-600">{t('This file type can’t be previewed here.')}</p>
                <a href={m.url} target="_blank" rel="noreferrer" className="btn-primary mt-4">{t('Open file')}</a>
              </div>
            )}
            {onPrev && (
              <button type="button" onClick={onPrev} aria-label={t('Previous file')} className="absolute top-1/2 left-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:left-4">
                <MIcon name="left" size={22} />
              </button>
            )}
            {onNext && (
              <button type="button" onClick={onNext} aria-label={t('Next file')} className="absolute top-1/2 right-2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20 sm:right-4">
                <MIcon name="right" size={22} />
              </button>
            )}
          </div>
        </div>

        {/* Details */}
        <aside className="max-h-[45dvh] w-full shrink-0 overflow-y-auto bg-white lg:max-h-none lg:w-96">
          <MediaDetails m={m} onChanged={onChanged} onDeleted={onDeleted} />
        </aside>
      </div>
    </dialog>
  );
}

function MediaDetails({ m, onChanged, onDeleted }: { m: MediaItem; onChanged: () => void; onDeleted: () => void }) {
  const { t } = useT();
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [alt, setAlt] = useState(m.alt ?? '');
  const [folder, setFolder] = useState(m.folder ?? '');
  const { run, pending } = useAction();
  const { data: usage } = useApi<{ inUse: boolean; uses: { kind: string; label: string }[] }>(`/manage/media/${m.id}/usage`);
  const kind = kindOf(m.mimeType);
  const changed = alt !== (m.alt ?? '') || folder !== (m.folder ?? '');
  async function save() {
    if (await run('save', () => api(`/manage/media/${m.id}`, { method: 'PATCH', json: { alt, folder } }), t('File details saved'))) onChanged();
  }
  async function remove() {
    const yes = await confirm({
      title: t('Delete this file?'),
      subject: m.filename,
      message: t('This cannot be undone.'),
      confirmLabel: t('Delete file'),
      danger: true,
    });
    if (!yes) return;
    if (await run('delete', () => api(`/manage/media/${m.id}`, { method: 'DELETE' }), t('Deleted {name}', { name: m.filename }))) onDeleted();
  }
  const copy = () => navigator.clipboard.writeText(m.url).then(() => toast.success(t('Link copied')), () => toast.error(t('Could not copy. Select the link and copy it manually.')));
  const row = (label: string, value: React.ReactNode) => (
    <div className="flex justify-between gap-4 py-2 text-sm"><dt className="text-slate-500">{label}</dt><dd className="min-w-0 truncate text-right font-medium text-ink-900">{value}</dd></div>
  );
  return (
    <div className="space-y-6 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-semibold break-all text-ink-900">{m.filename}</h2>
        <div className="mt-2"><Pill tone={KIND_STYLE[kind].tone} dot={false}>{typeLabel(m, t)}</Pill></div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={copy} className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-brand-700/40 hover:text-brand-700"><MIcon name="copy" size={16} /> {t('Copy link')}</button>
        <a href={m.url} download={m.filename} className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-brand-700/40 hover:text-brand-700"><MIcon name="download" size={16} /> {t('Download')}</a>
        <a href={m.url} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-brand-700/40 hover:text-brand-700"><MIcon name="external" size={16} /> {t('Open')}</a>
      </div>

      <dl className="divide-y divide-slate-100 border-y border-slate-100">
        {row(t('Size'), formatBytes(m.size))}
        {row(t('Uploaded'), formatDate(m.createdAt))}
        {row(t('Type'), m.mimeType)}
        {row(t('Folder'), m.folder || '—')}
      </dl>

      {can('media', 'update') && (
        <fieldset disabled={!!pending} className="space-y-4">
          <div>
            <label className="label" htmlFor="md-alt">{kind === 'image' ? t('Alt text') : t('Description')}</label>
            <textarea id="md-alt" className="input min-h-20 text-sm" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300}
              placeholder={kind === 'image' ? t('What the image shows, for screen readers') : t('What this file is')} />
          </div>
          <div>
            <label className="label" htmlFor="md-folder">{t('Folder')}</label>
            <input id="md-folder" className="input text-sm" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder={t('e.g. events')} maxLength={60} />
          </div>
          <SubmitButton type="button" className="btn-primary w-full" disabled={!changed} pending={pending === 'save'} pendingLabel={t('Saving…')} onClick={() => void save()}>{t('Save details')}</SubmitButton>
        </fieldset>
      )}

      <div>
        <p className="mb-2 text-sm font-semibold text-ink-900">{t('Where it’s used')}</p>
        {!usage ? <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner className="h-3.5 w-3.5" /> {t('Checking…')}</p>
          : usage.inUse ? (
            <ul className="space-y-1.5">
              {usage.uses.map((u, i) => (
                <li key={i} className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"><MIcon name="link" size={14} /> <span className="font-medium">{t(u.kind)}:</span> <span className="truncate">{u.label}</span></li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-500">{t('Not used anywhere yet.')}</p>}
      </div>

      {can('media', 'delete') && (
        <div className="border-t border-slate-100 pt-4">
          <SubmitButton type="button" className="btn w-full text-red-700 hover:bg-red-50" pending={pending === 'delete'} pendingLabel={t('Deleting…')} disabled={usage?.inUse || !!pending} onClick={() => void remove()}>
            <MIcon name="trash" size={15} /> {t('Delete file')}
          </SubmitButton>
          {usage?.inUse && <p className="mt-2 text-center text-xs text-slate-500">{t('Remove it from the pages above before deleting.')}</p>}
        </div>
      )}
    </div>
  );
}
