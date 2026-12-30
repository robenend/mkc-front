import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { parseVideo } from '../lib/video';
import { call, ClassView, Item, ItemRow, LearnError, Me, QuizResult } from './api';
import { buzz, initData, openOutside, supports, webApp, whenReady } from './telegram';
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

/** The church's cross of dots, filled in as the class is completed. */
const DOTS = [[50, 14], [28, 36], [50, 36], [72, 36], [50, 58], [50, 80]];
function CrossProgress({ percent, size = 64 }: { percent: number; size?: number }) {
  const on = percent >= 100 ? 6 : Math.floor((percent / 100) * 6);
  return (
    <svg viewBox="0 0 100 94" width={size} height={size} aria-hidden className="shrink-0">
      {DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9.5" fill={5 - i < on ? '#e09e1f' : 'var(--line)'} />)}
    </svg>
  );
}

const errorText = (e: unknown, t: T) => t(e instanceof Error ? e.message : 'Something went wrong. Please try again.');

function Problem({ error, onRetry }: { error: string; onRetry?: () => void }) {
  const { t } = useText();
  return (
    <div role="alert" className="space-y-4 rounded-2xl bg-card p-5">
      <p>{error}</p>
      {onRetry && <button type="button" className="quiet-button" onClick={onRetry}>{t('Try again')}</button>}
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

function Home({ me, lang, setLang, onOpen }: { me: Me; lang: Lang; setLang: (l: Lang) => void; onOpen: (id: string) => void }) {
  const { t } = useText();
  const { busy, error, act } = useAct();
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

      {me.classes.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-bold">{t('My classes')}</h2>
          {me.classes.map((c) => (
            <button key={c.id} type="button" onClick={() => onOpen(c.id)} className="block w-full overflow-hidden rounded-2xl bg-card text-left">
              {c.imageUrl && <img src={c.imageUrl} alt="" className="h-32 w-full object-cover" />}
              <span className="flex items-center gap-4 p-4">
                <CrossProgress percent={c.percent} size={52} />
                <span className="min-w-0 flex-1 space-y-2">
                  <span className="block font-semibold break-words">{c.title}</span>
                  <Bar percent={c.percent} label={c.title} />
                  <span className="block text-sm text-soft">{c.completed ? t('Finished') : c.closed ? t('This class has ended') : t('{done} of {total} done', { done: c.finished, total: c.total })}</span>
                </span>
                <span className="text-soft"><Icon name="next" /></span>
              </span>
            </button>
          ))}
        </section>
      ) : (
        <section className="space-y-2 rounded-2xl bg-card p-6 text-center">
          <p className="font-semibold">{t('You are not in a class yet')}</p>
          <p className="text-sm text-soft">{t('When a leader adds you to one, it appears here and the bot tells you.')}</p>
        </section>
      )}

      {me.open.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-bold">{t('Open to join')}</h2>
          {error && <Problem error={error} />}
          {me.open.map((c) => (
            <div key={c.id} className="space-y-3 rounded-2xl bg-card p-4">
              <div>
                <p className="font-semibold break-words">{c.title}</p>
                <p className="text-sm text-soft">{weeks(c.weeks)}{c.startsOn && +new Date(c.startsOn) > Date.now() ? ` · ${t('Starts {date}', { date: shortDate(c.startsOn, lang) })}` : ''}</p>
              </div>
              {c.description && <p className="line-clamp-4 text-sm whitespace-pre-line">{c.description}</p>}
              <button type="button" className="quiet-button" disabled={busy} onClick={() => void act(async () => { await call(`/classes/${c.id}/join`, {}); buzz('success'); onOpen(c.id); })}>{t('Join this class')}</button>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

/* --------------------------------------------------------------------------------- class */

function ItemLine({ item, onOpen }: { item: ItemRow; onOpen: () => void }) {
  const { t } = useText();
  const quiz = item.kind === 'QUIZ';
  return (
    <li>
      <button type="button" disabled={!item.open} onClick={onOpen} className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left disabled:text-soft">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${item.done ? 'bg-goodtint text-good' : item.open ? 'bg-tint text-accent' : 'bg-page text-soft'}`}>
          <Icon name={item.done ? 'check' : item.open ? (quiz ? 'quiz' : 'book') : 'lock'} size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{item.title}</span>
          <span className="block text-sm text-soft">
            {t(quiz ? 'Quiz' : 'Lesson')}{quiz && item.score !== null ? ` · ${t('Best score {n}%', { n: item.score })}` : ''}<span className="sr-only"> · {item.done ? t('Done') : !item.open ? t('Locked') : ''}</span>
          </span>
        </span>
      </button>
    </li>
  );
}

function ClassPage({ id, onBack, onItem }: { id: string; onBack: () => void; onItem: (id: string) => void }) {
  const { t, lang } = useText();
  const { data: c, error, load } = useLoad<ClassView>(`/classes/${id}`);
  if (!c) return <><Title onBack={onBack}>{t('My classes')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  const current = c.weeks.findIndex((w) => w.items.some((i) => i.id === c.nextId));
  const coming = c.weeks.find((w) => !w.started);
  const finished = c.total > 0 && c.finished === c.total;
  return (
    <>
      <Title onBack={onBack} small={c.leader ? t('Led by {name}', { name: c.leader }) : undefined}>{c.title}</Title>
      <section className="space-y-4 rounded-2xl bg-card p-5">
        <div className="flex items-center gap-4">
          <CrossProgress percent={c.percent} />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="font-semibold">{finished ? t('You finished the class!') : t('{done} of {total} done', { done: c.finished, total: c.total })}</p>
            <Bar percent={c.percent} label={c.title} />
          </div>
        </div>
        {finished ? <p className="text-sm text-soft">{t('Well done. You can open any lesson again.')}</p>
          : c.closed ? <p className="text-sm text-soft">{t('This class has ended')}</p>
          : !c.nextId && coming?.opensAt ? <p className="text-sm text-soft">{c.finished > 0 && <b className="text-text">{t('You are up to date!')} </b>}{t('The next week opens {date}.', { date: shortDate(coming.opensAt, lang) })}</p>
          : c.finished === 0 && c.description ? <p className="text-sm whitespace-pre-line text-soft">{c.description}</p> : null}
      </section>

      <div className="space-y-3">
        {c.weeks.map((w, i) => {
          const done = w.items.length > 0 && w.items.every((x) => x.done);
          return (
            <details key={w.id} open={i === (current < 0 ? 0 : current)} className="group overflow-hidden rounded-2xl bg-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-soft">{t('Week {n}', { n: i + 1 })}{!w.started && w.opensAt ? ` · ${t('Opens {date}', { date: shortDate(w.opensAt, lang) })}` : ''}</span>
                  <span className="block font-semibold break-words">{w.title}</span>
                </span>
                {done && <span className="text-good" title={t('Done')}><Icon name="check" /></span>}
                <span className="text-soft transition-transform group-open:rotate-180"><Icon name="down" /></span>
              </summary>
              {w.summary && <p className="px-4 pb-2 text-sm whitespace-pre-line text-soft">{w.summary}</p>}
              <ul className="divide-y divide-line border-t border-line">{w.items.map((x) => <ItemLine key={x.id} item={x} onOpen={() => onItem(x.id)} />)}</ul>
            </details>
          );
        })}
      </div>
      {c.nextId && !c.closed && <Bottom><button type="button" className="main-button" onClick={() => onItem(c.nextId!)}>{t(c.finished ? 'Continue' : 'Start')}</button></Bottom>}
    </>
  );
}

/* -------------------------------------------------------------------------- lesson and quiz */

function Video({ url }: { url: string }) {
  const { t } = useText();
  const v = parseVideo(url);
  if (!v) return <button type="button" className="quiet-button" onClick={() => openOutside(url)}><Icon name="play" size={17} /> {t('Watch the video')}</button>;
  const shape = `w-full rounded-2xl bg-black ${v.vertical ? 'aspect-[9/16]' : 'aspect-video'}`;
  return v.provider === 'file' ? <video controls playsInline preload="metadata" src={v.src} className={shape} /> : <iframe src={v.src} title={t('Watch the video')} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen className={shape} />;
}

function ItemPage({ id, onBack, onItem }: { id: string; onBack: () => void; onItem: (id: string) => void }) {
  const { t } = useText();
  const { data, error, load } = useLoad<Item>(`/items/${id}`);
  if (!data) return <><Title onBack={onBack}>{t('Lesson')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  return data.kind === 'QUIZ' ? <Quiz item={data} onBack={onBack} onItem={onItem} onReload={load} /> : <Lesson item={data} onBack={onBack} onItem={onItem} />;
}

function Lesson({ item, onBack, onItem }: { item: Item; onBack: () => void; onItem: (id: string) => void }) {
  const { t } = useText();
  const { busy, error, act } = useAct();
  const finish = () => act(async () => {
    const c = await call<ClassView>(`/items/${item.id}/done`, {});
    buzz('success');
    c.nextId ? onItem(c.nextId) : onBack();
  });
  return (
    <>
      <Title onBack={onBack} small={t('Lesson')}>{item.title}</Title>
      {item.passage && (
        <section className="flex items-center gap-3 rounded-2xl bg-tint p-4">
          <span className="text-accent"><Icon name="book" /></span>
          <p><span className="block text-sm text-soft">{t('Read in your Bible')}</span><span className="block text-lg font-bold">{item.passage}</span></p>
        </section>
      )}
      {item.videoUrl && <Video url={item.videoUrl} />}
      {item.body && <article className="rounded-2xl bg-card p-5"><LessonText text={item.body} /></article>}
      {item.fileUrl && <button type="button" className="quiet-button" onClick={() => openOutside(item.fileUrl!)}><Icon name="file" size={18} /> {t('Open the file')}</button>}
      <Bottom>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        {item.done || item.closed
          ? <button type="button" className="quiet-button" onClick={onBack}>{t('Back to the class')}</button>
          : <button type="button" className="main-button" disabled={busy} onClick={() => void finish()}>{busy ? t('Saving…') : t('I finished this lesson')}</button>}
      </Bottom>
    </>
  );
}

function Quiz({ item, onBack, onItem, onReload }: { item: Item; onBack: () => void; onItem: (id: string) => void; onReload: () => Promise<void> }) {
  const { t } = useText();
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
        <section className="flex items-center gap-4 rounded-2xl bg-card p-5">
          <p className={`text-4xl font-bold tabular-nums ${!result || result.passed ? 'text-good' : 'text-accent'}`}>{result ? result.score : item.bestScore}%</p>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold">{t(!result || result.passed ? 'You passed!' : 'Not yet, keep going')}</p>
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
          {result && !result.passed && <button type="button" className="main-button" onClick={retry}>{t('Try again')}</button>}
          {result?.passed && next && <button type="button" className="main-button" onClick={() => onItem(next)}>{t('Continue')}</button>}
          <button type="button" className="quiet-button" onClick={onBack}>{t('Back to the class')}</button>
          {!result && !item.closed && <button type="button" className="min-h-11 w-full text-sm font-semibold text-soft" onClick={retry}>{t('Take the quiz again')}</button>}
        </Bottom>
      </>
    );
  }

  const q = item.questions[Math.min(at, item.questions.length - 1)];
  const last = at >= item.questions.length - 1;
  return (
    <>
      <Title onBack={onBack} small={t('Quiz')}>{item.title}</Title>
      <div className="space-y-2">
        <p className="text-sm text-soft">{t('Question {n} of {total}', { n: at + 1, total: item.questions.length })}</p>
        <Bar percent={((at + 1) / item.questions.length) * 100} label={t('Question {n} of {total}', { n: at + 1, total: item.questions.length })} />
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-4 text-lg leading-snug font-bold break-words">{q.text}</legend>
        {q.options.map((o, i) => (
          <label key={`${q.id}-${i}`} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-transparent bg-card px-4 py-3 has-checked:border-accent has-checked:bg-tint has-focus-visible:outline-2 has-focus-visible:outline-accent">
            <input type="radio" name={q.id} className="h-5 w-5 shrink-0 accent-[#bf0a30]" checked={answers[q.id] === i} onChange={() => setAnswers({ ...answers, [q.id]: i })} />
            <span className="min-w-0 break-words">{o}</span>
          </label>
        ))}
      </fieldset>
      {at === 0 && <p className="text-sm text-soft">{t('You need {n}% to pass. You can try as often as you like.', { n: item.passPercent })}</p>}
      <Bottom>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-2">
          {at > 0 && <button type="button" className="quiet-button !w-auto" onClick={() => setAt(at - 1)}>{t('Previous')}</button>}
          <button type="button" className="main-button" disabled={busy || answers[q.id] === undefined} onClick={() => (last ? void send() : setAt(at + 1))}>{busy ? t('Saving…') : t(last ? 'Send my answers' : 'Next')}</button>
        </div>
      </Bottom>
    </>
  );
}

/* ------------------------------------------------------------------------------- connecting */

/** For someone the bot does not know yet: shares their number with the bot, then waits for it to find them. */
function Connect({ onConnected }: { onConnected: (me: Me) => void }) {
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
        try { return onConnected(await call<Me>('/me')); } catch { /* not found yet */ }
      }
      setState('failed');
    })();
  });
  return (
    <section className="my-auto space-y-4 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-tint text-accent"><Icon name="phone" size={28} /></span>
      <h1 className="text-xl font-bold">{t('Connect to the church')}</h1>
      <p className="text-soft" role="status">
        {state === 'checking' ? t('Checking your number…') : state === 'failed' ? t('We couldn’t find your number. The bot has sent you a message about what to do.')
          : canShare ? t('Share your phone number so we can find you in the church register.') : t('Go back to the chat, send /start and press “Share my phone number”.')}
      </p>
      {canShare && <button type="button" className="main-button" disabled={state === 'checking'} onClick={share}>{t(state === 'failed' ? 'Try again' : 'Share my phone number')}</button>}
    </section>
  );
}

/* -------------------------------------------------------------------------------------- app */

type View = { page: 'home' } | { page: 'class'; id: string } | { page: 'item'; id: string; classId: string };

export function App() {
  const [lang, setLangState] = useState<Lang>(() => savedLang() ?? 'en');
  const [me, setMe] = useState<Me>();
  const [error, setError] = useState<LearnError>();
  const [view, setView] = useState<View>({ page: 'home' });
  const [signedIn, setSignedIn] = useState(() => !!initData());
  const t = translator(lang);

  const load = useCallback(async () => {
    setError(undefined);
    try { setMe(await call<Me>('/me')); } catch (e) { setError(e as LearnError); }
  }, []);
  useEffect(() => { if (!signedIn) whenReady(() => setSignedIn(!!initData())); }, [signedIn]);
  useEffect(() => { if (signedIn && view.page === 'home') void load(); }, [signedIn, view.page, load]);
  // The language the church has on record for them, until they choose one here.
  useEffect(() => { if (me && !savedLang() && LANGS.some((l) => l.code === me.language)) setLangState(me.language as Lang); }, [me]);
  useEffect(() => { document.documentElement.lang = lang; document.title = t('My classes'); });
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const setLang = (l: Lang) => {
    try { localStorage.setItem(LANG_KEY, l); } catch { /* storage blocked */ }
    setLangState(l);
  };
  const back = useCallback(() => setView((v) => (v.page === 'item' ? { page: 'class', id: v.classId } : { page: 'home' })), []);
  // Telegram's own back button (and Android's) goes back inside the lessons.
  const inside = view.page !== 'home';
  useEffect(() => {
    let button: NonNullable<ReturnType<typeof webApp>>['BackButton'];
    let live = true;
    whenReady(() => {
      if (!live || !supports('6.1')) return;
      button = webApp()?.BackButton;
      if (inside) { button?.show(); button?.onClick(back); } else button?.hide();
    });
    return () => { live = false; button?.offClick(back); };
  }, [inside, back]);

  let body: ReactNode;
  if (!signedIn || error?.status === 401) {
    body = <section className="my-auto space-y-3 text-center"><h1 className="text-xl font-bold">{t('Open this in Telegram')}</h1><p className="text-soft">{t('Go to the church bot and send /learn, then press the button.')}</p></section>;
  } else if (error?.code === 'NOT_CONNECTED') body = <Connect onConnected={(m) => { setError(undefined); setMe(m); }} />;
  else if (view.page === 'class') body = <ClassPage key={view.id} id={view.id} onBack={back} onItem={(id) => setView({ page: 'item', id, classId: view.id })} />;
  else if (view.page === 'item') body = <ItemPage key={view.id} id={view.id} onBack={back} onItem={(id) => setView({ page: 'item', id, classId: view.classId })} />;
  else if (me) body = <Home me={me} lang={lang} setLang={setLang} onOpen={(id) => setView({ page: 'class', id })} />;
  else body = error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />;

  return (
    <LangContext.Provider value={{ lang, t }}>
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-5 px-4 pt-4">{body}<div className="h-1 shrink-0" /></main>
    </LangContext.Provider>
  );
}
