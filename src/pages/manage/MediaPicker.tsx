import { useEffect, useRef, useState } from 'react';
import { FormAlert, Spinner } from '../../components/feedback';
import { MIcon } from './ManageLayout';
import { PdfThumb } from './PdfView';
import { Page, qs, useApi } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { addUpload, useUploads } from '../../lib/uploads';
import { UploadRow } from './UploadTray';

export interface MediaItem {
  id: string; url: string; filename: string; mimeType: string; size: number; alt?: string | null; folder?: string | null; createdAt: string; branchId?: string | null;
}

export function formatBytes(n: number) {
  return n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
}

export type MediaKind = 'image' | 'pdf' | 'audio' | 'video' | 'file';
export function kindOf(mime: string): MediaKind {
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  return 'file';
}
/** `label` is English; translate with t() where shown. */
export const KIND_STYLE: Record<MediaKind, { icon: string; label: string; tile: string; tone: 'red' | 'violet' | 'blue' | 'slate' | 'green' }> = {
  image: { icon: 'image', label: 'Image', tile: 'bg-emerald-50 text-emerald-600', tone: 'green' },
  pdf: { icon: 'file', label: 'PDF', tile: 'bg-red-50 text-red-600', tone: 'red' },
  audio: { icon: 'music', label: 'Audio', tile: 'bg-violet-50 text-violet-600', tone: 'violet' },
  video: { icon: 'video', label: 'Video', tile: 'bg-sky-50 text-sky-600', tone: 'blue' },
  file: { icon: 'file', label: 'File', tile: 'bg-slate-100 text-slate-500', tone: 'slate' },
};
export const extOf = (m: MediaItem) => (m.filename.split('.').pop() ?? m.mimeType.split('/')[1] ?? '').toUpperCase();

/** Small square preview: the image itself, or a coloured tile with the file type. */
export function MediaThumb({ m, className = '' }: { m: MediaItem; className?: string }) {
  const kind = kindOf(m.mimeType);
  if (kind === 'image') return <img src={m.url} alt={m.alt ?? ''} loading="lazy" className={`object-cover ${className}`} />;
  const st = KIND_STYLE[kind];
  const tile = (
    <div className={`flex flex-col items-center justify-center gap-1.5 ${st.tile} ${className}`}>
      <MIcon name={st.icon} size={28} />
      <span className="rounded bg-white/80 px-1.5 py-0.5 text-[0.625rem] font-bold tracking-wide">{extOf(m)}</span>
    </div>
  );
  // A picture of the first page, so PDFs are recognisable at a glance.
  if (kind === 'pdf') return <PdfThumb url={m.url} className={className} fallback={tile} />;
  return tile;
}



/**
 * Upload box: hands the file to the upload queue (lib/uploads.ts), which sends it in the background. Deliberately not a <form>: it also appears inside the content editor's form (via the
 * media picker dialog), and nested forms are invalid HTML — pressing Upload would submit the outer form.
 */
export function UploadForm({ accept, onStart }: { accept?: string; onStart: (uploadId: number) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const altRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t } = useT();
  const isImage = !!file?.type.startsWith('image/');

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(f: File | undefined) {
    setError(null);
    setFile(f ?? null);
    if (f && f.type.startsWith('image/')) setTimeout(() => altRef.current?.focus(), 0);
  }

  function upload() {
    if (!file) return setError(t('Choose a file to upload.'));
    const alt = altRef.current?.value.trim() ?? '';
    if (isImage && !alt) {
      altRef.current?.focus();
      return setError(t('Describe the image (alt text) so people using screen readers know what it shows.'));
    }
    onStart(addUpload(file, alt, folderRef.current?.value.trim() ?? ''));
    // Ready for the next file; the folder stays, as files often go in together.
    if (fileRef.current) fileRef.current.value = '';
    if (altRef.current) altRef.current.value = '';
    setFile(null);
  }
  const acceptAttr = accept ? `${accept}/*` : 'image/*,audio/*,video/mp4,application/pdf';
  const kinds = accept === 'image' ? t('JPEG, PNG, WebP, GIF or AVIF') : accept === 'audio' ? t('MP3, M4A, OGG or WAV') : t('Images, PDF, audio (MP3) or video (MP4)');
  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
      onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && (e.target as HTMLInputElement).type !== 'file') { e.preventDefault(); upload(); } }}>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f && fileRef.current) { const dt = new DataTransfer(); dt.items.add(f); fileRef.current.files = dt.files; }
          choose(f);
        }}
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed px-4 py-7 text-center transition-colors sm:flex-row sm:text-left ${dragging ? 'border-brand-700 bg-brand-50/60' : file ? 'border-slate-200 bg-slate-50/60' : 'border-slate-200 hover:border-brand-700/40 hover:bg-slate-50/60'}`}
      >
        <input ref={fileRef} id="upload-file" type="file" accept={acceptAttr} className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
        {file ? (
          previewUrl ? <img src={previewUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover ring-1 ring-slate-200" />
            : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-slate-200"><MIcon name={file.type === 'application/pdf' ? 'file' : file.type.startsWith('audio/') ? 'music' : 'video'} size={26} /></span>
        ) : (
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors ${dragging ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-700'}`}><MIcon name="upload" size={22} /></span>
        )}
        <span className="min-w-0 flex-1">
          {file ? (
            <>
              <span className="block truncate text-sm font-semibold text-ink-900">{file.name}</span>
              <span className="block text-xs text-slate-500">{formatBytes(file.size)} · <span className="font-semibold text-brand-700">{t('Choose a different file')}</span></span>
            </>
          ) : (
            <>
              <span className="block text-sm font-semibold text-ink-900">{t('Click to choose or drag a file here')}</span>
              <span className="block text-xs text-slate-500">{kinds}</span>
            </>
          )}
        </span>
      </label>

      {file && (
        <fieldset className="grid gap-3 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="upload-alt">{isImage ? t('Alt text') : t('Description')}{isImage && <span className="text-red-700"> *</span>}</label>
            <input ref={altRef} id="upload-alt" className="input" maxLength={300} placeholder={isImage ? t('What the image shows') : t('What this file is (optional)')} />
          </div>
          <div>
            <label className="label" htmlFor="upload-folder">{t('Folder')}</label>
            <input ref={folderRef} id="upload-folder" className="input" maxLength={60} placeholder={t('e.g. events')} />
          </div>
          <button type="button" className="btn-primary" onClick={upload}><MIcon name="upload" size={15} /> {t('Upload')}</button>
        </fieldset>
      )}
      <FormAlert error={error} onDismiss={() => setError(null)} />
    </div>
  );
}

/** Button + dialog to choose or upload a file from the media library. */
export function MediaPicker({ accept, onPick, label }: { accept?: string; onPick: (m: MediaItem) => void; label?: string }) {
  const { t } = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  // The file uploaded from here is chosen when it finishes, even if the dialog was closed meanwhile.
  const [uploadId, setUploadId] = useState<number | null>(null);
  const upload = useUploads().jobs.find((j) => j.id === uploadId);
  const pick = (m: MediaItem) => { setUploadId(null); onPick(m); setOpen(false); };
  useEffect(() => {
    if (upload?.result) pick(upload.result);
  }, [upload?.result]);
  const { data, reload } = useApi<Page<MediaItem>>(open ? `/manage/media${qs({ q, kind: accept, pageSize: 60 })}` : null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <>
      <button type="button" className="btn-secondary shrink-0 !py-2" onClick={() => setOpen(true)}><MIcon name="media" size={15} /> {label ?? t('Choose')}</button>
      <dialog ref={ref} onClose={() => setOpen(false)} className="m-auto w-[min(60rem,95vw)] overflow-hidden rounded-xl p-0 shadow-2xl backdrop:bg-ink-950/50" aria-label={t('Media library')}>
        {open && (
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink-900">{accept === 'image' ? t('Choose an image') : accept === 'audio' ? t('Choose an audio file') : t('Choose a file')}</h2>
                <p className="text-sm text-slate-500">{t('Pick from the library or upload a new one.')}</p>
              </div>
              <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-ink-900" onClick={() => setOpen(false)} aria-label={t('Close')}><MIcon name="x" size={20} /></button>
            </div>
            <div className="space-y-4 overflow-y-auto p-6">
              {upload ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <UploadRow job={upload} />
                  {upload.status !== 'error' && <p className="mt-2 text-xs text-slate-600">{t('You can close this and keep working on the form. The file is added here when it’s ready.')}</p>}
                </div>
              ) : <UploadForm accept={accept} onStart={setUploadId} />}
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <MIcon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                  <input className="input pl-9" placeholder={t('Search the library')} aria-label={t('Search files')} value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <button type="button" className="btn-secondary !px-3" onClick={() => void reload()} aria-label={t('Refresh')}><MIcon name="refresh" size={15} /></button>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {data?.items.map((m) => (
                  <li key={m.id}>
                    <button type="button" className="group w-full overflow-hidden rounded-lg border border-slate-200 text-left transition hover:border-brand-700 hover:shadow-md focus-visible:ring-4 focus-visible:ring-brand-700/20"
                      onClick={() => pick(m)}>
                      <div className="relative">
                        <MediaThumb m={m} className="aspect-square w-full" />
                        <span className="absolute inset-0 flex items-center justify-center bg-brand-700/0 text-white opacity-0 transition group-hover:bg-brand-700/40 group-hover:opacity-100"><MIcon name="check" size={28} /></span>
                      </div>
                      <span className="block truncate px-2 py-1.5 text-xs font-medium text-slate-700">{m.filename}</span>
                    </button>
                  </li>
                ))}
                {data?.items.length === 0 && <li className="col-span-full py-8 text-center text-sm text-slate-500">{t('No files yet. Upload one above.')}</li>}
                {!data && <li className="col-span-full py-8 text-center"><Spinner className="mx-auto h-5 w-5 text-brand-700" /></li>}
              </ul>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
