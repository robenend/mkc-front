import type { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { openPdf } from '../lib/pdf';
import { Item } from './api';
import { errorText, Icon, ownTouches, Problem, Sheet, Tabs, useLayer, useLoad, useText } from './kit';
import { openOutside, tick } from './telegram';
import { Lang } from './text';
import { allTexts, BIBLES, matched, savedCompare, saveCompare, Verse } from './verses';

/* What a lesson points to, read without leaving it: its Bible passage, and its file. */

/** The Bible reading. Opens the verses when the server understands the reference; otherwise it only names it. */
export function Passage({ item }: { item: Item }) {
  const { t } = useText();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(item.passage!);
  const words = <><span className="text-c-fg"><Icon name="open" size={22} /></span><span className="min-w-0 flex-1"><span className="block text-xs text-c-ink">{t(item.verses ? 'Tap to read' : 'Read in your Bible')}</span><span className="block text-[0.9375rem] font-bold break-words">{item.passage}</span></span></>;
  const look = 'flex w-full items-center gap-3 rounded-2xl bg-c-bg px-3.5 py-3 text-left';
  if (!item.verses) return <div className={look}>{words}</div>;
  return (
    <>
      <button type="button" aria-haspopup="dialog" className={`press ${look}`} onClick={() => { tick(); setOpen(true); }}>{words}<span className="text-c-fg"><Icon name="next" size={18} /></span></button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title} long>{open && <VerseText id={item.id} onTitle={setTitle} />}</Sheet>
    </>
  );
}

/** The verses, in any language a leader approved, alone or with a second language under each verse. */
function VerseText({ id, onTitle }: { id: string; onTitle: (title: string) => void }) {
  const { t, lang } = useText();
  const { data, error, load } = useLoad(`/items/${id}/verses`, true, allTexts);
  const [chosen, setChosen] = useState<Lang>(lang);
  const [compare, setCompare] = useState(savedCompare);
  const bibles = BIBLES.filter((b) => data?.[b.code]);
  const main = bibles.find((b) => b.code === chosen)?.code ?? bibles[0]?.code;
  const others = bibles.filter((b) => b.code !== main);
  const second = compare && (others.find((b) => b.code === compare) ?? others[0])?.code;
  const text = main && data?.[main];
  const title = text?.parts.map((p) => p.title).join('; ');
  // Before the screen is drawn, so the title never lags behind the verses.
  useLayoutEffect(() => { if (title) onTitle(title); }, [title, onTitle]);
  if (error && !data) return <Problem error={errorText(error, t)} onRetry={() => void load()} />;
  if (!text) return <div className="space-y-3.5 pb-4"><span role="status" className="sr-only">{t('Loading…')}</span><span aria-hidden className="bone mb-5 block h-12 rounded-[0.875rem]" />{['w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-full', 'w-2/5'].map((w, i) => <span key={i} aria-hidden className={`bone block h-3.5 rounded-full ${w}`} />)}</div>;
  const beside = second ? data[second] : undefined;
  const pick = (l: Lang) => {
    tick();
    // Choosing the language now underneath swaps the two.
    if (l === second) keep(main);
    setChosen(l);
  };
  const keep = (l: Lang | null) => { setCompare(l); saveCompare(l); };
  const notices = beside ? [text, beside] : [text];
  return (
    <>
      {others.length > 0 && (
        <div className="space-y-1.5">
          <Tabs label={t('Language of the verses')} value={main} onChange={pick} items={bibles.map((b) => ({ value: b.code, label: b.name }))} />
          <button type="button" role="switch" aria-checked={!!second} onClick={() => { tick(); keep(second ? null : others[0].code); }} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-semibold">
            {t('Compare with another language')}
            <span aria-hidden className={`flex h-[1.625rem] w-11 shrink-0 rounded-full p-[0.1875rem] transition-colors ${second ? 'bg-progress' : 'bg-bone'}`}><span className={`h-5 w-5 rounded-full bg-white transition-transform ${second ? 'translate-x-[1.125rem]' : ''}`} /></span>
          </button>
          {second && others.length > 1 && <Tabs label={t('Compare with')} value={second} onChange={(l) => { tick(); keep(l); }} items={others.map((b) => ({ value: b.code, label: b.name }))} />}
        </div>
      )}
      {text.parts.map((p, i) => (
        <section key={i} className="space-y-2">
          {text.parts.length > 1 && <h3 className="text-[0.8125rem] font-semibold text-c-ink">{p.title}</h3>}
          <div className={beside ? 'space-y-4' : 'space-y-2'}>
            {matched(p.verses, beside?.parts[i]?.verses ?? []).map((g, k) => (
              <div key={k} className="space-y-2">
                {g.first.length > 0 && <Lines verses={g.first} lang={main} className="space-y-2 text-base leading-[1.7]" />}
                {g.second.length > 0 && <Lines verses={g.second} lang={second!} className="space-y-1.5 rounded-l-sm rounded-r-xl border-l-[3px] border-c-mid bg-c-bg/35 px-3 py-2 text-sm leading-relaxed text-soft" />}
              </div>
            ))}
          </div>
        </section>
      ))}
      {/* The Amharic text may only be used with its whole notice, so a long one is folded away, never cut. */}
      {!beside && text.notice.length < 40 ? <p className="text-xs text-soft">{text.name} · {text.notice}</p> : (
        <details className="group text-xs text-soft">
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden"><span className="min-w-0 truncate">{beside ? t('Both Bibles') : text.name} · {t('Copyright')}</span><span className="transition-transform group-open:rotate-180"><Icon name="down" size={14} /></span></summary>
          {notices.map((n) => <p key={n.name} className="pb-1 text-[0.6875rem] leading-snug">{beside && <b className="font-semibold">{n.name}: </b>}{n.notice}</p>)}
        </details>
      )}
    </>
  );
}

const Lines = ({ verses, lang, className }: { verses: Verse[]; lang: Lang; className: string }) => (
  <div lang={lang} className={className}>{verses.map((v) => <p key={v.n}><span className="mr-1.5 align-[0.15em] text-[0.6875rem] font-bold text-c-fg">{v.n}</span>{v.text}</p>)}</div>
);

const kindOf = (url: string) => {
  const end = url.split(/[?#]/)[0].split('.').pop()?.toLowerCase() ?? '';
  return end === 'pdf' ? 'pdf' : /^(mp3|m4a|aac|ogg|oga|opus|wav)$/.test(end) ? 'audio' : /^(jpe?g|png|webp|gif|avif)$/.test(end) ? 'image' : /^(mp4|webm|mov|m4v)$/.test(end) ? 'video' : 'other';
};

/** The lesson's file, shown here when it is a PDF, a picture, or something to listen to. */
export function LessonFile({ url, title }: { url: string; title: string }) {
  const { t } = useText();
  const [open, setOpen] = useState(false);
  const kind = kindOf(url);
  if (kind === 'audio') return <audio controls preload="none" src={url} aria-label={title} className="w-full" />;
  if (kind === 'video') return <video controls playsInline preload="metadata" src={url} aria-label={title} className="w-full rounded-2xl bg-black" />;
  if (kind === 'image') return <img src={url} alt={title} loading="lazy" className="w-full rounded-2xl" />;
  return (
    <>
      <button type="button" className="quiet-button press" onClick={() => { tick(); if (kind === 'pdf') setOpen(true); else openOutside(url); }}><Icon name="file" size={18} /> {t('Open the file')}</button>
      {open && <PdfReader url={url} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

const ZOOMS = [1, 1.5, 2, 3];

/** A PDF over the whole screen, page under page. */
function PdfReader({ url, title, onClose }: { url: string; title: string; onClose: () => void }) {
  const { t } = useText();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(1);
  useLayer(true, onClose);
  useEffect(() => { dialog.current?.showModal(); setWidth(scroller.current!.clientWidth - 24); }, []);
  useEffect(() => {
    let over = false;
    let close: (() => void) | undefined;
    openPdf(url).then((r) => { if (over) r.close(); else { close = r.close; setDoc(r.doc); } }, () => { if (!over) setFailed(true); });
    return () => { over = true; close?.(); };
  }, [url]);
  const button = 'press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-xl font-semibold disabled:opacity-40';
  return (
    <dialog ref={dialog} {...ownTouches} aria-label={title} onClose={onClose} className="reader m-0 h-dvh max-h-none w-screen max-w-none bg-page p-0 text-text">
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-2 px-3 py-2">
          <button type="button" className={button} aria-label={t('Close')} onClick={onClose}><Icon name="x" /></button>
          <div className="min-w-0 flex-1"><h2 className="truncate font-semibold">{title}</h2>{doc && <p className="text-xs text-soft tabular-nums">{t('Page {n} of {total}', { n: at, total: doc.numPages })}</p>}</div>
          <button type="button" className={button} aria-label={t('Smaller')} disabled={!doc || !zoom} onClick={() => setZoom((z) => z - 1)}>−</button>
          <button type="button" className={button} aria-label={t('Larger')} disabled={!doc || zoom === ZOOMS.length - 1} onClick={() => setZoom((z) => z + 1)}>+</button>
        </header>
        <div ref={scroller} tabIndex={0} className="min-h-0 flex-1 overflow-auto overscroll-contain px-3 pb-6" onScroll={(e) => {
          const middle = e.currentTarget.getBoundingClientRect().top + e.currentTarget.clientHeight / 2;
          const n = [...e.currentTarget.querySelectorAll('[data-page]')].filter((p) => p.getBoundingClientRect().top <= middle).length;
          if (n) setAt(n);
        }}>
          {failed ? <div className="space-y-3"><Problem error={t('This file could not be shown here.')} /><button type="button" className="quiet-button press" onClick={() => openOutside(url)}><Icon name="file" size={18} /> {t('Open the file')}</button></div>
            : !doc ? <div className="space-y-3"><span role="status" className="sr-only">{t('Loading…')}</span><span aria-hidden className="bone block aspect-[1/1.414] w-full rounded-lg" /></div>
            : <div className="w-fit space-y-3">{Array.from({ length: doc.numPages }, (_, i) => <PdfPage key={i} doc={doc} n={i + 1} width={width * ZOOMS[zoom]} />)}</div>}
        </div>
      </div>
    </dialog>
  );
}

/** One page, drawn when it comes near, and sharp again after zooming. */
function PdfPage({ doc, n, width }: { doc: PDFDocumentProxy; n: number; width: number }) {
  const { t } = useText();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [ratio, setRatio] = useState(1.414);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '800px' });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    // A page far away gives its memory back: phones run out with many large pages.
    if (!near) { setDrawn(false); if (canvas.current) canvas.current.width = canvas.current.height = 0; return; }
    let over = false;
    let task: { cancel(): void; promise: Promise<void> } | undefined;
    void (async () => {
      const page = await doc.getPage(n);
      if (over || !canvas.current) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      // At most about 4 million dots a page, which every phone can hold.
      const dots = Math.min(width * Math.min(devicePixelRatio || 1, 2), Math.sqrt((4e6 * base.width) / base.height));
      const viewport = page.getViewport({ scale: dots / base.width });
      canvas.current.width = Math.floor(viewport.width);
      canvas.current.height = Math.floor(viewport.height);
      task = page.render({ canvas: canvas.current, viewport });
      await task.promise;
      if (!over) setDrawn(true);
    })().catch(() => { /* closed, or drawn again at another size */ });
    return () => { over = true; task?.cancel(); };
  }, [doc, n, width, near]);
  return (
    <div ref={box} data-page={n} className="relative overflow-hidden rounded-lg bg-white" style={{ width, height: width * ratio }}>
      <canvas ref={canvas} role="img" aria-label={t('Page {n} of {total}', { n, total: doc.numPages })} className="block h-full w-full" />
      {!drawn && <span aria-hidden className="bone absolute inset-0" />}
    </div>
  );
}
