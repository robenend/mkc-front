import { createContext, CSSProperties, ReactNode, TouchEvent, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { call, LearnError } from './api';
import { buzz } from './telegram';
import { Lang, LANGS, T, translator } from './text';

/* ---------------------------------------------------------------- language and small pieces */

/** `nativeBack`: Telegram shows its own back button, so pages leave theirs out. */
export const LangContext = createContext<{ lang: Lang; t: T; nativeBack: boolean }>({ lang: 'en', t: translator('en'), nativeBack: false });
export const useText = () => useContext(LangContext);
export const LANG_KEY = 'learn-lang';
export const savedLang = (): Lang | null => {
  try { const l = localStorage.getItem(LANG_KEY); return LANGS.some((x) => x.code === l) ? (l as Lang) : null; } catch { return null; }
};

const PATHS = {
  check: 'M20 6 9 17l-5-5', lock: 'M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11', book: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20',
  quiz: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.1-1.5 2.4M12 17.5h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', back: 'm15 18-6-6 6-6', next: 'm9 18 6-6-6-6', x: 'M18 6 6 18M6 6l12 12',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z', mic: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v4', calendar: 'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2c3 3 4 6.500 4 10s-1 7-4 10c-3-3-4-6.500-4-10s1-7 4-10', pin: 'M12 22s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12ZM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1v2M12 21v2M3 12H1M23 12h-2M5 5 3.500 3.500M20.500 20.500 19 19M19 5l1.500-1.500M3.500 20.500 5 19', moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z', star: 'm12 2 3.100 6.300 6.900 1-5 4.900 1.200 6.800L12 17.800 5.800 21l1.200-6.800-5-4.900 6.900-1Z',
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2ZM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7', open: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14',
  file: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v6h6', play: 'M7 4v16l13-8Z', down: 'm6 9 6 6 6-6', phone: 'M7 2h10v20H7zM11 18h2',
};
export const Icon = ({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d={PATHS[name]} /></svg>
);

/** How far along. Always green, so it stands out on every class colour. */
export function Bar({ percent, label, on = 'page' }: { percent: number; label: string; on?: 'page' | 'class' }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className={`h-1.5 overflow-hidden rounded-full ${on === 'class' ? 'bg-card' : 'bg-track'}`}>
      <div className={`h-full rounded-full transition-[width] duration-500 bg-progress`} style={{ width: `${percent}%` }} />
    </div>
  );
}

/** Dots in the church's colours, thrown once when a quiz is passed or the class is finished. */
const PIECES = Array.from({ length: 28 }, (_, i) => ({
  '--x': `${Math.round(Math.cos(i * 2.4) * (60 + (i % 5) * 26))}px`, '--y': `${Math.round(Math.sin(i * 2.4) * (50 + (i % 4) * 30) - 60)}px`,
  background: ['#ec1d3a', '#f2b544', '#3d6fc4'][i % 3], animationDelay: `${(i % 6) * 30}ms`,
}) as CSSProperties);
export const Confetti = () => <div aria-hidden className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">{PIECES.map((style, i) => <span key={i} className="confetti" style={style} />)}</div>;

/** The quiz score, counting up inside a ring. */
export function ScoreRing({ score, passed }: { score: number; passed: boolean }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(score); return; }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 900);
      setShown(Math.round(score * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [score]);
  return (
    <div className={`relative mx-auto flex h-32 w-32 items-center justify-center ${passed ? 'text-good' : 'text-accent'}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--line)" strokeWidth="8" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray={`${shown} 100`} opacity={shown ? 1 : 0} />
      </svg>
      <p className="text-3xl font-bold tabular-nums"><span aria-hidden>{shown}%</span><span className="sr-only">{score}%</span></p>
    </div>
  );
}

export const errorText = (e: unknown, t: T) => t(e instanceof Error ? e.message : 'Something went wrong. Please try again.');

export function Problem({ error, onRetry }: { error: string; onRetry?: () => void }) {
  const { t } = useText();
  return (
    <div role="alert" className="space-y-4 rounded-2xl bg-card p-5">
      <p>{error}</p>
      {onRetry && <button type="button" className="quiet-button press" onClick={onRetry}>{t('Try again')}</button>}
    </div>
  );
}

/** Answers already seen, so pages opened again show at once and refresh behind. Lessons are never kept: their state must be current. */
const seen = new Map<string, unknown>();
/** Loads an address, and again when it changes. `path` includes the language. `get` must be the same function each time. */
export function useLoad<D>(path: string, keep = false, get: (path: string) => Promise<D> = call) {
  const [state, setState] = useState<{ path: string; data?: D }>(() => ({ path, data: seen.get(path) as D | undefined }));
  const [error, setError] = useState<LearnError>();
  const load = useCallback(async () => {
    setError(undefined);
    try {
      const data = await get(path);
      if (keep) seen.set(path, data);
      setState({ path, data });
    } catch (e) { setError(e as LearnError); }
  }, [path, keep, get]);
  useEffect(() => { void load(); }, [load]);
  return { data: state.path === path ? state.data : (seen.get(path) as D | undefined), error, load };
}

/** Runs one action at a time and keeps its error message. */
export function useAct() {
  const { t } = useText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const running = useRef(false);
  const act = async (f: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    try { await f(); } catch (e) { setError(errorText(e, t)); buzz('error'); } finally { running.current = false; setBusy(false); }
  };
  return { busy, error, act };
}

/** Text with paragraphs, "## headings" and "- lists". Shown as text, never as HTML. */
export function LessonText({ text }: { text: string }) {
  return (
    <div className="space-y-3.5 text-[0.9375rem] leading-[1.6]">
      {text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p, i) => {
        const lines = p.split('\n');
        if (lines.length === 1 && /^#{1,3} /.test(p)) return <h2 key={i} className="pt-1.5 text-base font-bold">{p.replace(/^#+ /, '')}</h2>;
        if (lines.every((l) => /^[-•] /.test(l.trim()))) {
          return <ol key={i} className="space-y-3">{lines.map((l, k) => <li key={k} className="flex gap-3"><span aria-hidden className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-c-bg text-xs font-bold text-c-ink">{k + 1}</span><span>{l.trim().slice(2)}</span></li>)}</ol>;
        }
        return <p key={i} className="whitespace-pre-line">{p}</p>;
      })}
    </div>
  );
}

/** Actions stay at the bottom of the screen, within reach of the thumb. */
export const Bottom = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-0 z-10 -mx-4 mt-auto space-y-2 bg-page px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom),var(--tg-safe-area-inset-bottom,0px))]">{children}</div>
);

export function Title({ onBack, small, children }: { onBack: () => void; small?: ReactNode; children: ReactNode }) {
  const { t, nativeBack } = useText();
  return (
    <header className="flex items-start gap-3">
      {!nativeBack && <button type="button" onClick={onBack} aria-label={t('Back')} className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card"><Icon name="back" /></button>}
      <div className="min-w-0 flex-1 pt-1">
        {small && <p className="text-xs font-semibold text-soft">{small}</p>}
        <h1 className="text-xl leading-tight font-bold break-words">{children}</h1>
      </div>
    </header>
  );
}

/** Panels and readers lying over the page. Telegram's back button closes the top one before it leaves the page (App.tsx). */
export const layers: (() => void)[] = [];
export function useLayer(open: boolean, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const layer = () => close.current();
    layers.push(layer);
    return () => { layers.splice(layers.indexOf(layer), 1); };
  }, [open]);
}

/** Swipes inside a panel belong to the panel, not to the lesson behind it. */
export const ownTouches = { onTouchStart: (e: TouchEvent) => e.stopPropagation(), onTouchEnd: (e: TouchEvent) => e.stopPropagation() };

/** A panel that slides up from the bottom. Closes on Escape and on a tap outside. `long`: its title and a close button stay in view while it scrolls. */
export function Sheet({ open, onClose, title, long, children }: { open: boolean; onClose: () => void; title: string; long?: boolean; children: ReactNode }) {
  const { t } = useText();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) ref.current?.showModal(); else ref.current?.close(); }, [open]);
  useLayer(open, onClose);
  return (
    <dialog ref={ref} {...ownTouches} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="sheet m-0 mx-auto mt-auto w-full max-w-xl rounded-t-3xl bg-card p-0 text-text">
      <div className="space-y-4 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {long ? (
          <header className="sticky top-0 z-10 -mx-5 -mt-5 mb-0 flex items-center justify-between gap-3 bg-card px-5 pt-4 pb-2">
            <h2 className="min-w-0 text-base font-bold break-words">{title}</h2>
            <button type="button" aria-label={t('Close')} onClick={onClose} className="press -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-track"><Icon name="x" size={18} /></button>
          </header>
        ) : <h2 className="text-base font-bold">{title}</h2>}
        {children}
      </div>
    </dialog>
  );
}

export function LanguageList({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="space-y-2">
      {LANGS.map((l) => (
        <button key={l.code} type="button" lang={l.code} aria-pressed={l.code === lang} onClick={() => setLang(l.code)} className={`press flex min-h-12 w-full items-center justify-between rounded-[0.9375rem] border-2 px-4 text-left font-semibold ${l.code === lang ? 'border-accent bg-tint' : 'border-line'}`}>
          {l.name}{l.code === lang && <span className="text-accent"><Icon name="check" /></span>}
        </button>
      ))}
    </div>
  );
}

/** A choice between a few views of a page. */
export function Tabs<V extends string>({ value, onChange, items, label }: { value: V; onChange: (v: V) => void; items: { value: V; label: string }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1.5 rounded-[0.875rem] bg-track p-1">
      {items.map((i) => <button key={i.value} type="button" role="tab" aria-selected={i.value === value} onClick={() => onChange(i.value)} className={`press min-h-10 flex-1 rounded-[0.6875rem] px-1 text-[0.8125rem] font-semibold ${i.value === value ? 'bg-card text-text' : 'text-soft'}`}>{i.label}</button>)}
    </div>
  );
}

/** A section title with an optional "See all". */
export const Head = ({ title, action }: { title: string; action?: ReactNode }) => <div className="flex min-h-8 items-center justify-between gap-3"><h2 className="text-[0.9375rem] font-semibold">{title}</h2>{action}</div>;
export const PageTitle = ({ children }: { children: ReactNode }) => <h1 className="text-xl leading-tight font-bold">{children}</h1>;
/** A row of cards that scrolls sideways, to the edges of the screen. */
export const Shelf = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="space-y-1.5"><Head title={title} action={action} /><div className="shelf -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4">{children}</div></section>
);
