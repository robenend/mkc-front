import { createContext, CSSProperties, ReactNode, TouchEvent, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { parseVideo } from '../lib/video';
import { askIn, call, ClassView, Item, ItemRow, LearnError, Me, QuizResult } from './api';
import { buzz, initData, openOutside, supports, tick, webApp, whenReady } from './telegram';
import { Lang, LANGS, shortDate, T, translator } from './text';

/* ---------------------------------------------------------------- language and small pieces */

const LangContext = createContext<{ lang: Lang; t: T }>({ lang: 'en', t: translator('en') });
const useText = () => useContext(LangContext);
const LANG_KEY = 'learn-lang';
const savedLang = (): Lang | null => {
  try { const l = localStorage.getItem(LANG_KEY); return LANGS.some((x) => x.code === l) ? (l as Lang) : null; } catch { return null; }
};

const PATHS = {
  check: 'M20 6 9 17l-5-5', lock: 'M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11', book: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20',
  quiz: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.1-1.5 2.4M12 17.5h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20', back: 'm15 18-6-6 6-6', next: 'm9 18 6-6-6-6', x: 'M18 6 6 18M6 6l12 12',
  file: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v6h6', play: 'M7 4v16l13-8Z', down: 'm6 9 6 6 6-6', phone: 'M7 2h10v20H7zM11 18h2',
};
const Icon = ({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d={PATHS[name]} /></svg>
);

function Bar({ percent, label }: { percent: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${percent}%` }} />
    </div>
  );
}

/** The church's cross of dots, filled in from the foot as the class is completed. `onDark` for the navy card. */
const DOTS = [[50, 14], [28, 36], [50, 36], [72, 36], [50, 58], [50, 80]];
function CrossProgress({ percent, size = 64, onDark }: { percent: number; size?: number; onDark?: boolean }) {
  const on = percent >= 100 ? 6 : Math.floor((percent / 100) * 6);
  return (
    <svg viewBox="0 0 100 94" width={size} height={size} aria-hidden className="shrink-0">
      {DOTS.map(([x, y], i) => {
        const lit = 5 - i < on;
        return <circle key={i} cx={x} cy={y} r="9.5" className={lit ? 'dot-lit' : ''} style={{ animationDelay: `${(5 - i) * 90}ms` }} fill={lit ? '#f2b544' : onDark ? 'rgb(255 255 255 / 0.16)' : 'var(--line)'} />;
      })}
    </svg>
  );
}

/** Dots in the church's colours, thrown once when a quiz is passed or the class is finished. */
const PIECES = Array.from({ length: 28 }, (_, i) => ({
  '--x': `${Math.round(Math.cos(i * 2.4) * (60 + (i % 5) * 26))}px`, '--y': `${Math.round(Math.sin(i * 2.4) * (50 + (i % 4) * 30) - 60)}px`,
  background: ['#ec1d3a', '#f2b544', '#3d6fc4'][i % 3], animationDelay: `${(i % 6) * 30}ms`,
}) as CSSProperties);
const Confetti = () => <div aria-hidden className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">{PIECES.map((style, i) => <span key={i} className="confetti" style={style} />)}</div>;

/** The quiz score, counting up inside a ring. */
function ScoreRing({ score, passed }: { score: number; passed: boolean }) {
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
    <div className={`relative mx-auto flex h-36 w-36 items-center justify-center ${passed ? 'text-good' : 'text-accent'}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="44" fill="none" stroke="var(--line)" strokeWidth="8" />
        <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" pathLength="100" strokeDasharray={`${shown} 100`} opacity={shown ? 1 : 0} />
      </svg>
      <p className="text-4xl font-bold tabular-nums"><span aria-hidden>{shown}%</span><span className="sr-only">{score}%</span></p>
    </div>
  );
}

const errorText = (e: unknown, t: T) => t(e instanceof Error ? e.message : 'Something went wrong. Please try again.');

function Problem({ error, onRetry }: { error: string; onRetry?: () => void }) {
  const { t } = useText();
  return (
    <div role="alert" className="space-y-4 rounded-2xl bg-card p-5">
      <p>{error}</p>
      {onRetry && <button type="button" className="quiet-button press" onClick={onRetry}>{t('Try again')}</button>}
    </div>
  );
}

function Waiting() {
  const { t } = useText();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const x = setTimeout(() => setSlow(true), 5000); return () => clearTimeout(x); }, []);
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{t('Loading…')}</span>
      {[28, 20, 20].map((h, i) => <div key={i} className="animate-pulse rounded-2xl bg-card" style={{ height: `${h / 4}rem` }} />)}
      {slow && <p className="pt-2 text-center text-sm text-soft">{t('Starting up. This can take up to a minute the first time.')}</p>}
    </div>
  );
}

/** Loads once per address; `set` replaces the data after an action. */
function useLoad<D>(path: string) {
  const [data, set] = useState<D>();
  const [error, setError] = useState<LearnError>();
  const load = useCallback(async () => {
    setError(undefined);
    try { set(await call<D>(path)); } catch (e) { setError(e as LearnError); }
  }, [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, load, set };
}

/** Runs one action at a time and keeps its error message. */
function useAct() {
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
function LessonText({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[1.0625rem] leading-relaxed">
      {text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p, i) => {
        const lines = p.split('\n');
        if (lines.length === 1 && /^#{1,3} /.test(p)) return <h2 key={i} className="pt-2 text-lg font-bold">{p.replace(/^#+ /, '')}</h2>;
        if (lines.every((l) => /^[-•] /.test(l.trim()))) return <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-accent">{lines.map((l, k) => <li key={k}>{l.trim().slice(2)}</li>)}</ul>;
        return <p key={i} className="whitespace-pre-line">{p}</p>;
      })}
    </div>
  );
}

/** Actions stay at the bottom of the screen, within reach of the thumb. */
const Bottom = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-0 z-10 -mx-4 mt-auto space-y-2 border-t border-line bg-page px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{children}</div>
);

function Title({ onBack, small, children }: { onBack: () => void; small?: ReactNode; children: ReactNode }) {
  const { t } = useText();
  return (
    <header className="flex items-start gap-3">
      <button type="button" onClick={onBack} aria-label={t('Back')} className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card"><Icon name="back" /></button>
      <div className="min-w-0 flex-1 pt-1">
        {small && <p className="text-sm text-soft">{small}</p>}
        <h1 className="text-xl leading-snug font-bold break-words">{children}</h1>
      </div>
    </header>
  );
}

/* ---------------------------------------------------------------------------------- home */

function Home({ me, lang, setLang, onOpen, onConnected }: { me: Me; lang: Lang; setLang: (l: Lang) => void; onOpen: (classId: string, itemId?: string) => void; onConnected: (me: Me) => void }) {
  const { t } = useText();
  const { busy, error, act } = useAct();
  // The class with something to do comes first, large; the rest are listed under it.
  const current = me.classes.find((c) => c.next && !c.closed) ?? me.classes[0];
  const others = me.classes.filter((c) => c !== current);
  // The class whose shared link was opened comes first.
  const shared = (useLocation().state as { shared?: string } | null)?.shared;
  const open = [...me.open].sort((a, b) => Number(b.id === shared) - Number(a.id === shared));
  const weeks = (n: number) => (n === 1 ? t('1 week') : t('{n} weeks', { n }));
  return (
    <>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-soft">{me.church}</p>
          <h1 className="text-2xl font-bold break-words">{t('Hello, {name}', { name: me.name })}</h1>
        </div>
        <select aria-label={t('Language')} value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="h-11 shrink-0 rounded-xl border border-line bg-card px-2 text-sm">
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
      </header>

      {current && (
        <section className="relative overflow-hidden rounded-3xl bg-navy p-5 text-white">
          {current.imageUrl && <img src={current.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
          <button type="button" onClick={() => onOpen(current.id)} className="relative flex w-full items-center gap-4 text-left">
            <CrossProgress percent={current.percent} size={92} onDark />
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-snug font-bold break-words">{current.title}</span>
              <span className="mt-1.5 block text-sm text-white/75">{current.completed ? t('Finished') : current.closed ? t('This class has ended') : t('{done} of {total} done', { done: current.finished, total: current.total })}</span>
            </span>
          </button>
          {current.next && !current.closed ? (
            <button type="button" onClick={() => onOpen(current.id, current.next!.id)} className="press relative mt-5 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left text-[#0b1e38]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Icon name={current.next.kind === 'QUIZ' ? 'quiz' : 'play'} size={16} /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[#5a677a]">{t(current.finished ? 'Continue' : 'Start')}</span><span className="block truncate font-semibold">{current.next.title}</span></span>
              <Icon name="next" size={18} />
            </button>
          ) : (
            <button type="button" onClick={() => onOpen(current.id)} className="press relative mt-5 flex min-h-12 w-full items-center justify-center rounded-2xl bg-white/15 px-4 font-semibold">{t('Open the class')}</button>
          )}
        </section>
      )}
      {others.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold">{t('My classes')}</h2>
          {others.map((c) => (
            <button key={c.id} type="button" onClick={() => onOpen(c.id)} className="press flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left">
              <CrossProgress percent={c.percent} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{c.title}</span>
                <span className="block text-sm text-soft">{c.completed ? t('Finished') : c.closed ? t('This class has ended') : t('{done} of {total} done', { done: c.finished, total: c.total })}</span>
              </span>
              <span className="text-soft"><Icon name="next" /></span>
            </button>
          ))}
        </section>
      )}
      {me.classes.length === 0 && me.open.length === 0 && (
        <section className="space-y-2 rounded-2xl bg-card p-6 text-center">
          <p className="font-semibold">{t('You are not in a class yet')}</p>
          <p className="text-sm text-soft">{t('When a leader adds you to one, it appears here and the bot tells you.')}</p>
        </section>
      )}

      {me.open.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold">{t('Open to join')}</h2>
          {error && <Problem error={error} />}
          {open.map((c) => (
            <div key={c.id} className="space-y-3 rounded-2xl bg-card p-4">
              <div>
                <p className="font-semibold break-words">{c.title}</p>
                <p className="text-sm text-soft">{weeks(c.weeks)}{c.startsOn && +new Date(c.startsOn) > Date.now() ? ` · ${t('Starts {date}', { date: shortDate(c.startsOn, lang) })}` : ''}</p>
              </div>
              {c.description && <p className="line-clamp-4 text-sm whitespace-pre-line">{c.description}</p>}
              <button type="button" className="quiet-button press" disabled={busy} onClick={() => void act(async () => { await call(`/classes/${c.id}/join`, {}); buzz('success'); onOpen(c.id); })}>{t('Join this class')}</button>
              {!me.connected && <p className="text-xs text-soft">{t('The class leader will see your Telegram name and your progress.')}</p>}
            </div>
          ))}
        </section>
      )}
      {!me.connected && <div className="rounded-2xl bg-card p-5"><Connect small onConnected={onConnected} /></div>}
    </>
  );
}

/* --------------------------------------------------------------------------------- class */

/** How far each step of the path is from the left, so it winds. */
const BENDS = [8, 44, 64, 44];
const ROW = 88;

/** One week as a winding path. The next lesson stands out; locked ones say what opens them. */
function Path({ items, from, nextId, onOpen, onLocked }: { items: ItemRow[]; from: number; nextId: string | null; onOpen: (id: string) => void; onLocked: () => void }) {
  const { t } = useText();
  const [shaken, setShaken] = useState('');
  const x = (i: number) => BENDS[(from + i) % BENDS.length] + 28;
  return (
    <ol className="relative">
      <svg aria-hidden className="absolute inset-0 h-full w-full overflow-visible" fill="none">
        {items.slice(1).map((item, i) => {
          const [a, b, y] = [x(i), x(i + 1), i * ROW + ROW / 2];
          return <path key={item.id} d={`M${a} ${y} C${a} ${y + ROW / 2} ${b} ${y + ROW / 2} ${b} ${y + ROW}`} stroke={items[i].done ? '#f2b544' : 'var(--line)'} strokeWidth="6" strokeLinecap="round" strokeDasharray={items[i].done ? undefined : '1 13'} />;
        })}
      </svg>
      {items.map((item, i) => {
        const quiz = item.kind === 'QUIZ';
        const next = item.id === nextId;
        const look = item.done ? 'bg-[#f2b544] text-[#3b2800]' : next ? 'step-next bg-brand text-white' : 'border-2 border-line bg-card text-soft';
        return (
          <li key={item.id} className="relative" style={{ height: ROW, paddingLeft: x(i) - 28 }}>
            <button type="button" aria-disabled={!item.open} aria-current={next ? 'step' : undefined} className={`press flex h-full w-full items-center gap-3 text-left ${shaken === item.id ? 'shake' : ''}`} onAnimationEnd={() => setShaken('')}
              onClick={() => { if (item.open) { tick(); onOpen(item.id); } else { buzz('error'); setShaken(item.id); onLocked(); } }}>
              <span className={`flex h-14 w-14 shrink-0 items-center justify-center ${quiz ? 'rounded-2xl' : 'rounded-full'} ${look}`}><Icon name={item.done ? 'check' : item.open ? (quiz ? 'quiz' : 'book') : 'lock'} size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className={`line-clamp-2 leading-snug font-semibold break-words ${item.open ? '' : 'text-soft'}`}>{item.title}</span>
                <span className="block text-sm text-soft">{t(quiz ? 'Quiz' : 'Lesson')}{quiz && item.score !== null ? ` · ${t('Best score {n}%', { n: item.score })}` : ''}<span className="sr-only"> · {item.done ? t('Done') : !item.open ? t('Locked') : ''}</span></span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function ClassPage({ id, onBack, onItem }: { id: string; onBack: () => void; onItem: (id: string) => void }) {
  const { t, lang } = useText();
  const { data: c, error, load } = useLoad<ClassView>(`/classes/${id}`);
  const [hint, setHint] = useState('');
  useEffect(() => { if (!hint) return; const x = setTimeout(() => setHint(''), 2600); return () => clearTimeout(x); }, [hint]);
  // Long classes open where the student is.
  const nextId = c?.finished ? c.nextId : null;
  useEffect(() => { if (nextId) document.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'center' }); }, [nextId]);
  // A shared link to a class they have not joined yet: the home page offers it.
  if (error?.status === 404) return <Navigate to="/learn" replace state={{ shared: id }} />;
  if (!c) return <><Title onBack={onBack}>{t('My classes')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  const coming = c.weeks.find((w) => !w.started);
  const finished = c.total > 0 && c.finished === c.total;
  let before = 0;
  return (
    <>
      <Title onBack={onBack} small={c.leader ? t('Led by {name}', { name: c.leader }) : undefined}>{c.title}</Title>
      <section className="relative space-y-3 rounded-3xl bg-navy p-5 text-white">
        {finished && <Confetti />}
        <div className="flex items-center gap-4">
          <CrossProgress percent={c.percent} size={76} onDark />
          <div className="min-w-0 flex-1">
            <p className="text-3xl font-bold tabular-nums">{c.percent}%</p>
            <p className="text-sm text-white/75">{finished ? t('You finished the class!') : t('{done} of {total} done', { done: c.finished, total: c.total })}</p>
          </div>
        </div>
        {finished ? <p className="text-sm text-white/75">{t('Well done. You can open any lesson again.')}</p>
          : c.closed ? <p className="text-sm text-white/75">{t('This class has ended')}</p>
          : !c.nextId && coming?.opensAt ? <p className="text-sm text-white/75">{c.finished > 0 && <b className="text-white">{t('You are up to date!')} </b>}{t('The next week opens {date}.', { date: shortDate(coming.opensAt, lang) })}</p>
          : c.finished === 0 && c.description ? <p className="text-sm whitespace-pre-line text-white/75">{c.description}</p> : null}
      </section>

      {c.weeks.map((w, i) => {
        const from = before;
        before += w.items.length;
        const locked = !w.started && w.opensAt ? t('Opens {date}', { date: shortDate(w.opensAt, lang) }) : '';
        return (
          <section key={w.id} className="space-y-2">
            <header className="rounded-2xl bg-card px-4 py-3">
              <p className="text-sm text-soft">{t('Week {n}', { n: i + 1 })}{locked && ` · ${locked}`}</p>
              <h2 className="text-lg leading-snug font-bold break-words">{w.title}</h2>
              {w.summary && <p className="mt-0.5 text-sm whitespace-pre-line text-soft">{w.summary}</p>}
            </header>
            <Path items={w.items} from={from} nextId={c.closed ? null : c.nextId} onOpen={onItem} onLocked={() => setHint(locked || t('Finish the lessons before this one first.'))} />
          </section>
        );
      })}
      <p role="status" className={`sticky bottom-24 z-20 mx-auto w-fit rounded-full bg-text px-4 py-2 text-sm font-medium text-page transition-opacity ${hint ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>{hint}</p>
      {c.nextId && !c.closed && <Bottom><button type="button" className="main-button press" onClick={() => onItem(c.nextId!)}>{t(c.finished ? 'Continue' : 'Start')}</button></Bottom>}
    </>
  );
}

/* -------------------------------------------------------------------------- lesson and quiz */

function Video({ url }: { url: string }) {
  const { t } = useText();
  const v = parseVideo(url);
  if (!v) return <button type="button" className="quiet-button press" onClick={() => openOutside(url)}><Icon name="play" size={17} /> {t('Watch the video')}</button>;
  const shape = `w-full rounded-2xl bg-black ${v.vertical ? 'aspect-[9/16]' : 'aspect-video'}`;
  return v.provider === 'file' ? <video controls playsInline preload="metadata" src={v.src} className={shape} /> : <iframe src={v.src} title={t('Watch the video')} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen className={shape} />;
}

function ItemPage({ id, onBack, onItem }: { id: string; onBack: () => void; onItem: (id: string) => void }) {
  const { t } = useText();
  const { data, error, load } = useLoad<Item>(`/items/${id}`);
  if (!data) return <><Title onBack={onBack}>{t('Lesson')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  return data.kind === 'QUIZ' ? <Quiz item={data} onBack={onBack} onItem={onItem} onReload={load} /> : <Lesson item={data} onBack={onBack} onItem={onItem} />;
}

/** A lesson's text cut at its "## headings" into cards. A heading with nothing under it goes above the next one. */
function cardsOf(body: string): { over: string; title: string; text: string }[] {
  const cards: { over: string; title: string; text: string }[] = [];
  let over = '';
  for (const part of body.split(/\n(?=#{1,3} )/).map((p) => p.trim()).filter(Boolean)) {
    const [, title = '', text = part] = part.match(/^#{1,3} ([^\n]+)\n*([\s\S]*)$/) ?? [];
    if (title && !text.trim()) { over = title; continue; }
    cards.push({ over, title, text: text.trim() });
    over = '';
  }
  if (over) cards.push({ over: '', title: over, text: '' });
  return cards;
}

/** Moves through steps with a swipe or the arrow keys, remembering the direction for the animation. */
function useSteps(count: number) {
  const [{ at, dir }, set] = useState({ at: 0, dir: 'next' });
  const go = useCallback((to: number) => set((s) => (to < 0 || to >= count || to === s.at ? s : { at: to, dir: to > s.at ? 'next' : 'prev' })), [count]);
  const start = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => { window.scrollTo(0, 0); }, [at]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [at, go]);
  const swipe = {
    onTouchStart: (e: TouchEvent) => { start.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; },
    onTouchEnd: (e: TouchEvent) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.8) { tick(); go(at + (dx < 0 ? 1 : -1)); }
    },
  };
  return { at, go, swipe, motion: dir === 'next' ? 'slide-next' : 'slide-prev' };
}

function Lesson({ item, onBack, onItem }: { item: Item; onBack: () => void; onItem: (id: string) => void }) {
  const { t } = useText();
  const { busy, error, act } = useAct();
  const cards = useMemo(() => cardsOf(item.body ?? ''), [item.body]);
  const count = Math.max(1, cards.length);
  const { at, go, swipe, motion } = useSteps(count);
  const card = cards[at];
  const last = at === count - 1;
  const finish = () => act(async () => {
    const c = await call<ClassView>(`/items/${item.id}/done`, {});
    buzz('success');
    c.nextId ? onItem(c.nextId) : onBack();
  });
  return (
    <>
      <Title onBack={onBack} small={t('Lesson')}>{item.title}</Title>
      {count > 1 && (
        <nav aria-label={t('Parts of this lesson')} className="flex gap-1.5">
          {cards.map((_, i) => <button key={i} type="button" aria-label={t('Part {n} of {total}', { n: i + 1, total: count })} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)} className="group flex h-6 flex-1 items-center"><span className={`h-1.5 w-full rounded-full transition-colors duration-300 ${i <= at ? 'bg-brand' : 'bg-line'}`} /></button>)}
        </nav>
      )}
      <div key={at} {...swipe} className={`flex-1 space-y-4 ${motion}`}>
        {at === 0 && item.passage && (
          <section className="flex items-center gap-4 rounded-3xl bg-navy p-5 text-white">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/12 text-[#f2b544]"><Icon name="book" size={24} /></span>
            <p><span className="block text-sm text-white/75">{t('Read in your Bible')}</span><span className="block text-xl leading-snug font-bold">{item.passage}</span></p>
          </section>
        )}
        {at === 0 && item.videoUrl && <Video url={item.videoUrl} />}
        {card && (
          <article className="space-y-3 rounded-3xl bg-card p-5">
            {card.over && <p className="text-sm font-semibold text-accent">{card.over}</p>}
            {card.title && <h2 className="text-xl leading-snug font-bold break-words">{card.title}</h2>}
            <LessonText text={card.text} />
          </article>
        )}
        {last && item.fileUrl && <button type="button" className="quiet-button press" onClick={() => openOutside(item.fileUrl!)}><Icon name="file" size={18} /> {t('Open the file')}</button>}
      </div>
      <Bottom>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-2">
          {at > 0 && <button type="button" className="quiet-button press !w-14 shrink-0 !px-0" aria-label={t('Previous')} onClick={() => go(at - 1)}><Icon name="back" /></button>}
          {!last ? <button type="button" className="main-button press" onClick={() => { tick(); go(at + 1); }}>{t('Next')} <Icon name="next" size={18} /></button>
            : item.done || item.closed ? <button type="button" className="quiet-button press" onClick={onBack}>{t('Back to the class')}</button>
            : <button type="button" className="main-button press" disabled={busy} onClick={() => void finish()}>{busy ? t('Saving…') : <><Icon name="check" size={18} /> {t('I finished this lesson')}</>}</button>}
        </div>
      </Bottom>
    </>
  );
}

function Quiz({ item, onBack, onItem, onReload }: { item: Item; onBack: () => void; onItem: (id: string) => void; onReload: () => Promise<void> }) {
  const { t, lang } = useText();
  const { busy, error, act } = useAct();
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [again, setAgain] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [at, result]);

  const send = () => act(async () => {
    try {
      const r = await call<QuizResult>(`/items/${item.id}/answers`, { answers });
      setResult(r);
      buzz(r.passed ? 'success' : 'error');
    } catch (e) {
      // The questions were edited while they were being answered.
      if ((e as LearnError).status === 400) { setAnswers({}); setAt(0); await onReload(); }
      throw e;
    }
  });
  const retry = () => { setResult(null); setAnswers({}); setAt(0); setAgain(true); };

  // After sending, or when looking back at a quiz passed earlier.
  if (result || (item.done && !again)) {
    const marks = new Map(result?.questions.map((q) => [q.id, q]));
    const next = result?.class.nextId ?? null;
    return (
      <>
        <Title onBack={onBack} small={t('Quiz')}>{item.title}</Title>
        <section className="relative space-y-4 rounded-3xl bg-card p-6 text-center">
          {result?.passed && <Confetti />}
          <ScoreRing score={result ? result.score : item.bestScore ?? 100} passed={!result || result.passed} />
          <div>
            <p className="text-xl font-bold">{t(!result || result.passed ? 'You passed!' : 'Not yet, keep going')}</p>
            {result && <p className="text-sm text-soft">{t('{correct} of {total} right', { correct: result.correct, total: result.total })}</p>}
            {result && !result.passed && <p className="mt-1 text-sm text-soft">{t('Look at the lesson again, then try once more. You need {n}%.', { n: item.passPercent })}</p>}
          </div>
        </section>
        <ol className="space-y-3">
          {item.questions.map((q) => {
            const mark = marks.get(q.id);
            const answer = mark?.answer ?? q.answer;
            const explanation = mark?.explanation ?? q.explanation;
            return (
              <li key={q.id} className="space-y-1.5 rounded-2xl bg-card p-4">
                <p className="font-semibold break-words">{q.text}</p>
                {mark && <p className={`flex items-center gap-1.5 text-sm ${mark.right ? 'text-good' : 'text-accent'}`}><Icon name={mark.right ? 'check' : 'x'} size={16} /> <span><span className="font-semibold">{t(mark.right ? 'Right' : 'Wrong')}</span> · {q.options[answers[q.id]]}</span></p>}
                {answer !== undefined && !mark?.right && <p className="text-sm">{t('Right answer: {answer}', { answer: q.options[answer] })}</p>}
                {explanation && <p className="text-sm whitespace-pre-line text-soft">{explanation}</p>}
              </li>
            );
          })}
        </ol>
        <Bottom>
          {result && !result.passed && <button type="button" className="main-button press" onClick={retry}>{t('Try again')}</button>}
          {result?.passed && next && <button type="button" className="main-button press" onClick={() => onItem(next)}>{t('Continue')}</button>}
          <button type="button" className="quiet-button press" onClick={onBack}>{t('Back to the class')}</button>
          {!result && !item.closed && <button type="button" className="min-h-11 w-full text-sm font-semibold text-soft" onClick={retry}>{t('Take the quiz again')}</button>}
        </Bottom>
      </>
    );
  }

  const q = item.questions[Math.min(at, item.questions.length - 1)];
  const last = at >= item.questions.length - 1;
  const LETTERS = lang === 'am' ? 'ሀለሐመሠረ' : 'ABCDEF';
  return (
    <>
      <Title onBack={onBack} small={t('Quiz')}>{item.title}</Title>
      <div className="space-y-2">
        <p className="text-sm text-soft">{t('Question {n} of {total}', { n: at + 1, total: item.questions.length })}</p>
        <Bar percent={((at + 1) / item.questions.length) * 100} label={t('Question {n} of {total}', { n: at + 1, total: item.questions.length })} />
      </div>
      <fieldset key={q.id} className="slide-next space-y-3">
        <legend className="mb-5 text-[1.375rem] leading-snug font-bold break-words">{q.text}</legend>
        {q.options.map((o, i) => (
          <label key={`${q.id}-${i}`} className="press flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 border-line bg-card px-3.5 py-3 has-checked:border-accent has-checked:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-accent">
            <input type="radio" name={q.id} className="peer sr-only" checked={answers[q.id] === i} onChange={() => { tick(); setAnswers({ ...answers, [q.id]: i }); }} />
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-page font-bold text-soft transition-colors peer-checked:bg-brand peer-checked:text-white">{LETTERS[i]}</span>
            <span className="min-w-0 font-medium break-words">{o}</span>
          </label>
        ))}
      </fieldset>
      {at === 0 && <p className="text-sm text-soft">{t('You need {n}% to pass. You can try as often as you like.', { n: item.passPercent })}</p>}
      <Bottom>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-2">
          {at > 0 && <button type="button" className="quiet-button !w-auto" onClick={() => setAt(at - 1)}>{t('Previous')}</button>}
          <button type="button" className="main-button press" disabled={busy || answers[q.id] === undefined} onClick={() => (last ? void send() : setAt(at + 1))}>{busy ? t('Saving…') : t(last ? 'Send my answers' : 'Next')}</button>
        </div>
      </Bottom>
    </>
  );
}

/* ------------------------------------------------------------------------------- connecting */

/** For someone the bot does not know yet: shares their number with the bot, then waits for it to find them. */
function Connect({ onConnected, small }: { onConnected: (me: Me) => void; small?: boolean }) {
  const { t } = useText();
  const [state, setState] = useState<'ask' | 'checking' | 'failed'>('ask');
  const [canShare, setCanShare] = useState(false);
  useEffect(() => whenReady(() => setCanShare(supports('6.9'))), []);
  const share = () => webApp()?.requestContact?.((shared) => {
    if (!shared) return;
    setState('checking');
    void (async () => {
      for (let i = 0; i < 8; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        try { const me = await call<Me>('/me'); if (me.connected) return onConnected(me); } catch { /* not found yet */ }
      }
      setState('failed');
    })();
  });
  return (
    <section className={`space-y-4 text-center ${small ? '' : 'my-auto'}`}>
      <span hidden={small} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-tint text-accent"><Icon name="phone" size={28} /></span>
      <h2 className={small ? 'font-bold' : 'text-xl font-bold'}>{t(small ? 'Do you attend our church?' : 'Connect to the church')}</h2>
      <p className="text-soft" role="status">
        {state === 'checking' ? t('Checking your number…') : state === 'failed' ? t('We couldn’t find your number. The bot has sent you a message about what to do.')
          : canShare ? t('Share your phone number so we can find you in the church register.') : t('Go back to the chat, send /start and press “Share my phone number”.')}
      </p>
      {canShare && <button type="button" className={small ? 'quiet-button' : 'main-button'} disabled={state === 'checking'} onClick={share}>{t(state === 'failed' ? 'Try again' : 'Share my phone number')}</button>}
    </section>
  );
}

/* -------------------------------------------------------------------------------------- app */

/** Loads who is using the app, then shows the page for the address: /learn, /learn/<class>, /learn/<class>/<lesson>. */
export function App() {
  const [lang, setLangState] = useState<Lang>(() => savedLang() ?? 'en');
  const [me, setMe] = useState<Me>();
  const [error, setError] = useState<LearnError>();
  const [signedIn, setSignedIn] = useState(() => !!initData());
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const t = translator(lang);
  askIn(savedLang() !== null || me ? lang : '');

  const parts = pathname.split('/').filter(Boolean).slice(1);
  const home = parts.length === 0;
  const up = `/learn${parts.length > 1 ? `/${parts[0]}` : ''}`;

  const load = useCallback(async () => {
    setError(undefined);
    try { setMe(await call<Me>('/me')); } catch (e) { setError(e as LearnError); }
  }, []);
  useEffect(() => { if (!signedIn) whenReady(() => setSignedIn(!!initData())); }, [signedIn]);
  // Loaded first on any page (it decides the language), and again on the home page to show new progress.
  const known = !!me;
  useEffect(() => { if (signedIn && (home || !known)) void load(); }, [signedIn, home, known, lang, load]);
  // The language the church has on record for them, until they choose one here.
  useEffect(() => { if (me && !savedLang() && LANGS.some((l) => l.code === me.language)) setLangState(me.language as Lang); }, [me]);
  useEffect(() => { document.documentElement.lang = lang; document.title = t('My classes'); });
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const setLang = (l: Lang) => {
    try { localStorage.setItem(LANG_KEY, l); } catch { /* storage blocked */ }
    setLangState(l);
  };
  const back = useCallback(() => void navigate(up), [navigate, up]);
  // Telegram's own back button (and Android's) goes back inside the lessons.
  useEffect(() => {
    let button: NonNullable<ReturnType<typeof webApp>>['BackButton'];
    let live = true;
    whenReady(() => {
      if (!live || !supports('6.1')) return;
      button = webApp()?.BackButton;
      if (home) button?.hide();
      else { button?.show(); button?.onClick(back); }
    });
    return () => { live = false; button?.offClick(back); };
  }, [home, back]);

  let body: ReactNode;
  if (!signedIn || error?.status === 401) {
    body = <section className="my-auto space-y-3 text-center"><h1 className="text-xl font-bold">{t('Open this in Telegram')}</h1><p className="text-soft">{t('Go to the church bot and send /learn, then press the button.')}</p></section>;
  } else if (error?.code === 'NOT_CONNECTED') body = <Connect onConnected={(m) => { setError(undefined); setMe(m); }} />;
  else if (!me) body = error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />;
  else {
    body = (
      <Routes>
        <Route path="/learn" element={<Home me={me} lang={lang} setLang={setLang} onConnected={setMe} onOpen={(id, item) => void navigate(`/learn/${id}${item ? `/${item}` : ''}`)} />} />
        <Route path="/learn/:classId" element={<ClassRoute onBack={back} />} />
        <Route path="/learn/:classId/:itemId" element={<ItemRoute onBack={back} />} />
        <Route path="*" element={<Navigate to="/learn" replace />} />
      </Routes>
    );
  }
  return (
    <LangContext.Provider value={{ lang, t }}>
      <main key={me ? pathname : 'start'} className="page mx-auto flex overflow-x-clip min-h-screen w-full max-w-xl flex-col gap-5 px-4 pt-4">{body}<div className="h-1 shrink-0" /></main>
    </LangContext.Provider>
  );
}

function ClassRoute({ onBack }: { onBack: () => void }) {
  const { classId = '' } = useParams();
  const navigate = useNavigate();
  return <ClassPage id={classId} onBack={onBack} onItem={(id) => void navigate(`/learn/${classId}/${id}`)} />;
}

function ItemRoute({ onBack }: { onBack: () => void }) {
  const { classId = '', itemId = '' } = useParams();
  const navigate = useNavigate();
  // The next lesson takes this one's place, so going back always leads to the class.
  return <ItemPage id={itemId} onBack={onBack} onItem={(id) => void navigate(`/learn/${classId}/${id}`, { replace: true })} />;
}
