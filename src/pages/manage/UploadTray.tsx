import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '../../components/feedback';
import { TFn, useT } from '../../lib/i18n';
import { removeUpload, retryUpload, UploadJob, useUploads } from '../../lib/uploads';
import { MIcon } from './ManageLayout';

function timeLeft(seconds: number, t: TFn) {
  if (seconds < 60) return t('{n} sec left', { n: Math.max(1, Math.ceil(seconds)) });
  return t('{n} min left', { n: Math.ceil(seconds / 60) });
}

const isSent = (job: UploadJob) => !!job.progress && job.progress.sent >= job.progress.total;
const percent = (job: UploadJob) => (job.status === 'done' ? 100 : job.progress ? Math.floor((job.progress.sent / job.progress.total) * 100) : 0);

/** One file: percentage, amount sent, speed and time left, with cancel or try again. */
export function UploadRow({ job }: { job: UploadJob }) {
  const { t } = useT();
  const { file, progress, status } = job;
  const pct = percent(job);
  const sent = isSent(job);
  const mb = (n: number) => (n / 1e6).toFixed(1);
  const iconBtn = '-my-1 shrink-0 rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-ink-900';
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink-900" title={file.name}>{file.name}</p>
        {status === 'sending' && <span className="text-sm font-semibold text-ink-900 tabular-nums">{pct}%</span>}
        {status === 'done' && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white"><MIcon name="check" size={12} /></span>}
        {status === 'error' && <button type="button" className={iconBtn} onClick={() => retryUpload(job.id)} aria-label={t('Try uploading {name} again', { name: file.name })} title={t('Try again')}><MIcon name="refresh" size={15} /></button>}
        {/* Once everything is sent the server is already storing it, so it can no longer be cancelled. */}
        {!(status === 'sending' && sent) && (
          <button type="button" className={iconBtn} onClick={() => removeUpload(job.id)}
            aria-label={status === 'waiting' || status === 'sending' ? t('Cancel uploading {name}', { name: file.name }) : t('Dismiss')} title={status === 'waiting' || status === 'sending' ? t('Cancel upload') : t('Dismiss')}>
            <MIcon name="x" size={15} />
          </button>
        )}
      </div>
      {status === 'sending' && (
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label={t('Uploading {name}…', { name: file.name })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div className={`h-full rounded-full bg-brand-700 transition-[width] duration-200 ${sent ? 'animate-pulse' : ''}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      <p className="flex flex-wrap justify-between gap-x-3 text-xs text-slate-600 tabular-nums">
        {status === 'waiting' && <span>{t('Waiting for its turn')}</span>}
        {status === 'done' && <span className="text-emerald-700">{t('Uploaded to the media library')}</span>}
        {status === 'error' && <span role="alert" className="text-red-700">{errorMessage(job.error, 'Something went wrong. Please try again.')}</span>}
        {status === 'sending' && (sent ? <span>{t('Sent. Saving the file…')}</span> : !progress ? <span>{t('Starting…')}</span> : (
          <>
            <span>{t('{sent} of {total} MB', { sent: mb(progress.sent), total: mb(progress.total) })}</span>
            {progress.speed > 0 && <span>{progress.speed < 1e5 ? `${Math.round(progress.speed / 1e3)} KB/s` : `${mb(progress.speed)} MB/s`}</span>}
            {progress.speed > 0 && <span>{timeLeft((progress.total - progress.sent) / progress.speed, t)}</span>}
          </>
        ))}
      </p>
    </div>
  );
}

/** Uploads in progress, in the corner of every management page. */
export function UploadTray() {
  const { t } = useT();
  const { jobs } = useUploads();
  const [folded, setFolded] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const shown = jobs.length > 0;

  // Lift short messages (toasts), which use the same corner, above the box.
  useEffect(() => {
    const el = ref.current;
    if (!shown || !el) return;
    const root = document.documentElement.style;
    const ro = new ResizeObserver(() => root.setProperty('--toast-bottom', `${el.offsetHeight + 12}px`));
    ro.observe(el);
    return () => { ro.disconnect(); root.removeProperty('--toast-bottom'); };
  }, [shown]);

  if (!shown) return null;
  const active = jobs.filter((j) => j.status === 'waiting' || j.status === 'sending');
  const failed = jobs.filter((j) => j.status === 'error').length;
  const now = jobs.find((j) => j.status === 'sending');
  const title = active.length ? t(active.length === 1 ? 'Uploading {n} file' : 'Uploading {n} files', { n: active.length })
    : failed ? t('Upload failed') : t('Upload finished');
  return (
    <section ref={ref} aria-label={t('Uploads')} className="menu-pop fixed right-4 bottom-4 left-4 z-40 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-ink-900/15 sm:left-auto sm:w-88">
      <button type="button" onClick={() => setFolded((v) => !v)} aria-expanded={!folded} className="flex w-full items-center gap-2.5 bg-ink-900 px-4 py-2.5 text-left text-sm font-semibold text-white">
        <MIcon name={active.length ? 'upload' : failed ? 'alert' : 'check'} size={16} />
        <span className="flex-1" role="status">{title}</span>
        {folded && now && <span className="tabular-nums">{percent(now)}%</span>}
        <MIcon name="left" size={16} className={`transition-transform ${folded ? 'rotate-90' : '-rotate-90'}`} />
      </button>
      {!folded && (
        <ul className="max-h-[40dvh] divide-y divide-slate-100 overflow-y-auto">
          {jobs.map((j) => <li key={j.id} className="px-4 py-3"><UploadRow job={j} /></li>)}
        </ul>
      )}
    </section>
  );
}
