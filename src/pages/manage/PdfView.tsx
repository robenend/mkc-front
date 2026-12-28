import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Spinner } from '../../components/feedback';
import { MIcon } from './ManageLayout';
import { useT } from '../../lib/i18n';

/**
 * PDFs are drawn with PDF.js rather than the browser's own viewer, so they look the same everywhere
 * (phones don't show PDFs inside a page) and the grid can show a picture of the first page.
 * PDF.js is large, so it is only downloaded the first time a PDF is shown.
 */
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;
function loadPdfjs() {
  pdfjsPromise ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return pdfjsPromise;
}

/** Opens a PDF. Call `close()` when done to free the worker's memory. */
async function openPdf(url: string): Promise<{ doc: PDFDocumentProxy; close: () => void }> {
  const lib = await loadPdfjs();
  const task = lib.getDocument({ url });
  const doc = await task.promise;
  return { doc, close: () => void task.destroy() };
}

/** First pages already drawn, by file URL, so thumbnails don't redraw when the grid re-renders. */
const thumbCache = new Map<string, string>();

/** Picture of a PDF's first page, drawn once it scrolls into view. Shows `fallback` if it can't be drawn. */
export function PdfThumb({ url, className = '', fallback }: { url: string; className?: string; fallback: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState(() => thumbCache.get(url) ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (src || failed || !ref.current) return;
    let cancelled = false;
    const io = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      try {
        const { doc, close } = await openPdf(url);
        const page = await doc.getPage(1);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 360 / base.width });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport }).promise;
        const data = canvas.toDataURL('image/webp', 0.8);
        close();
        thumbCache.set(url, data);
        if (!cancelled) setSrc(data);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }, { rootMargin: '200px' });
    io.observe(ref.current);
    return () => { cancelled = true; io.disconnect(); };
  }, [url, src, failed]);
  if (failed) return <>{fallback}</>;
  return (
    <div ref={ref} className={`relative overflow-hidden bg-slate-100 ${className}`}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover object-top" /> : <div className="absolute inset-0 animate-pulse bg-slate-200/60" />}
    </div>
  );
}

/** Scrollable viewer with every page, zoom, and a page counter. */
export function PdfViewer({ url, title }: { url: string; title: string }) {
  const { t } = useT();
  const scroller = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [error, setError] = useState(false);
  const [width, setWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [current, setCurrent] = useState(1);

  useEffect(() => {
    let cancelled = false;
    let close: (() => void) | null = null;
    openPdf(url).then((r) => { close = r.close; if (cancelled) r.close(); else setDoc(r.doc); }, () => !cancelled && setError(true));
    return () => { cancelled = true; close?.(); };
  }, [url]);

  // Pages fill the available width (up to a comfortable reading size); zoom scales from there.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.min(el.clientWidth - 32, 900)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-xl bg-white p-8 text-center">
        <MIcon name="alert" size={28} className="text-amber-600" />
        <p className="text-sm text-slate-600">{t('This PDF couldn’t be shown here.')}</p>
        <a href={url} target="_blank" rel="noreferrer" className="btn-primary">{t('Open the PDF')}</a>
      </div>
    );
  }
  return (
    <div className="relative h-full w-full">
      <div ref={scroller} aria-label={title} className="h-full overflow-auto rounded-xl bg-slate-700/40 px-4 py-4"
        onScroll={(e) => {
          // The page whose top is nearest the top of the view counts as the current page.
          const pages = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-page]')];
          const top = e.currentTarget.getBoundingClientRect().top + 40;
          const visible = pages.filter((p) => p.getBoundingClientRect().top <= top).pop();
          if (visible) setCurrent(Number(visible.dataset.page));
        }}>
        {!doc && <div className="flex h-full items-center justify-center gap-3 text-sm text-white/80"><Spinner className="h-5 w-5" /> {t('Opening PDF…')}</div>}
        {doc && width > 0 && (
          <div className="mx-auto flex w-fit flex-col items-center gap-4">
            {Array.from({ length: doc.numPages }, (_, i) => <PdfPage key={i} doc={doc} number={i + 1} width={width * zoom} />)}
          </div>
        )}
      </div>
      {doc && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-ink-950/85 px-2 py-1 text-white shadow-xl backdrop-blur">
          <span className="px-2 text-xs font-semibold tabular-nums">{t('Page {n} of {total}', { n: current, total: doc.numPages })}</span>
          <span className="h-4 w-px bg-white/20" />
          <button type="button" className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-30" disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))} aria-label={t('Zoom out')}><MIcon name="zoomOut" size={16} /></button>
          <button type="button" className="min-w-12 rounded-full px-1.5 py-1 text-xs font-semibold tabular-nums hover:bg-white/10" onClick={() => setZoom(1)} title={t('Fit to width')}>{Math.round(zoom * 100)}%</button>
          <button type="button" className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-30" disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z * 1.25))} aria-label={t('Zoom in')}><MIcon name="zoomIn" size={16} /></button>
        </div>
      )}
    </div>
  );
}

/** One page, drawn sharp for the screen's pixel density, only once it comes near the view. */
function PdfPage({ doc, number, width }: { doc: PDFDocumentProxy; number: number; width: number }) {
  const { t } = useT();
  const holder = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.414);
  const [visible, setVisible] = useState(number <= 2);

  useEffect(() => {
    if (visible || !holder.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(holder.current);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let task: { cancel: () => void; promise: Promise<void> } | null = null;
    let cancelled = false;
    void doc.getPage(number).then((page) => {
      if (cancelled || !canvasRef.current) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      task = page.render({ canvas, viewport });
      task.promise.catch(() => { /* cancelled by a newer zoom level */ });
    });
    return () => { cancelled = true; task?.cancel(); };
  }, [doc, number, width, visible]);

  return (
    <div ref={holder} data-page={number} className="relative bg-white shadow-lg" style={{ width, height: width * ratio }}>
      <canvas ref={canvasRef} className="block h-full w-full" aria-label={t('Page {n}', { n: number })} />
    </div>
  );
}
