import { TouchEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { parseVideo } from '../lib/video';
import { call, ClassView, Item, LearnError, QuizResult } from './api';
import { Bar, Bottom, Confetti, errorText, Icon, LessonText, Problem, ScoreRing, Title, useAct, useLoad, useText, Waiting } from './kit';
import { Drawing } from './art';
import { applySize, buzz, openOutside, savedSize, SIZES, tick } from './telegram';

/* -------------------------------------------------------------------------- lesson and quiz */

/** The provider's player is only loaded when pressed, so pages open fast on mobile data. */
export function Video({ url, onPlay }: { url: string; onPlay?: () => void }) {
  const { t } = useText();
  const [playing, setPlaying] = useState(false);
  const v = parseVideo(url);
  if (!v) return <button type="button" className="quiet-button press" onClick={() => openOutside(url)}><Icon name="play" size={17} /> {t('Watch the video')}</button>;
  const shape = `w-full rounded-2xl bg-black ${v.vertical ? 'aspect-[9/16]' : 'aspect-video'}`;
  return v.provider === 'file' ? <video controls playsInline preload="metadata" src={v.src} onPlay={onPlay} className={shape} />
    : !playing ? (
      <button type="button" aria-label={t('Watch the video')} onClick={() => { setPlaying(true); onPlay?.(); }} className={`press relative block overflow-hidden ${shape}`}>
        {v.thumb && <img src={v.thumb} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <span className="absolute inset-0 flex items-center justify-center bg-black/25"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white shadow-xl"><Icon name="play" size={26} /></span></span>
      </button>
    ) : <iframe src={`${v.src}${v.src.includes('?') ? '&' : '?'}autoplay=1`} title={t('Watch the video')} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen className={shape} />;
}

export function ItemPage({ id, onBack, onItem }: { id: string; onBack: () => void; onItem: (id: string) => void }) {
  const { t } = useText();
  const { data, error, load } = useLoad<Item>(`/items/${id}`);
  if (!data) return <><Title onBack={onBack}>{t('Lesson')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  return <div className={`c${data.colour} flex flex-1 flex-col gap-4`}>{data.kind === 'QUIZ' ? <Quiz item={data} onBack={onBack} onItem={onItem} onReload={load} /> : <Lesson item={data} onBack={onBack} onItem={onItem} />}</div>;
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
      <Title onBack={onBack} small={[item.classTitle, t('Week {n}', { n: item.week })].join(' · ')}>{item.title}</Title>
      {count > 1 && (
        <nav aria-label={t('Parts of this lesson')} className="flex gap-1.5">
          {cards.map((_, i) => <button key={i} type="button" aria-label={t('Part {n} of {total}', { n: i + 1, total: count })} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)} className="flex h-6 flex-1 items-center"><span className={`h-1 w-full rounded-full transition-colors duration-300 ${i <= at ? 'bg-c-solid' : 'bg-track'}`} /></button>)}
        </nav>
      )}
      <div key={at} {...swipe} className={`flex-1 space-y-4 ${motion}`}>
        {at === 0 && item.passage && (
          <section className="flex items-center gap-3 rounded-2xl bg-c-bg px-3.5 py-3">
            <span className="text-c-fg"><Icon name="open" size={22} /></span>
            <p><span className="block text-xs text-c-ink">{t('Read in your Bible')}</span><span className="block text-[0.9375rem] font-bold">{item.passage}</span></p>
          </section>
        )}
        {at === 0 && item.videoUrl && <Video url={item.videoUrl} />}
        {card && (
          <article className="space-y-2.5 pt-2">
            {card.over && <p className="text-xs font-semibold text-soft">{card.over}</p>}
            {card.title && <h2 className="text-base leading-snug font-bold break-words">{card.title}</h2>}
            <LessonText text={card.text} />
          </article>
        )}
        {at === 0 && !item.videoUrl && <div className="flex h-40 items-center justify-center overflow-hidden rounded-[1.25rem] bg-c-bg"><span className="flex h-32 w-32 items-center justify-center rounded-full bg-c-mid"><Drawing title={item.title} className="h-20 w-20" /></span></div>}
        {last && item.fileUrl && <button type="button" className="quiet-button press" onClick={() => openOutside(item.fileUrl!)}><Icon name="file" size={18} /> {t('Open the file')}</button>}
      </div>
      <Bottom>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <div className="flex gap-2">
          {at > 0 && <button type="button" className="quiet-button press !w-12 shrink-0 !px-0" aria-label={t('Previous')} onClick={() => go(at - 1)}><Icon name="back" /></button>}
          <TextSize />
          {!last ? <button type="button" className="main-button press" onClick={() => { tick(); go(at + 1); }}>{t('Next')} <Icon name="next" size={18} /></button>
            : item.done || item.closed ? <button type="button" className="quiet-button press" onClick={onBack}>{t('Back to the class')}</button>
            : <button type="button" className="main-button press" disabled={busy} onClick={() => void finish()}>{busy ? t('Saving…') : <><Icon name="check" size={18} /> {t('I finished this lesson')}</>}</button>}
        </div>
      </Bottom>
    </>
  );
}

/** Goes through the text sizes, one tap at a time. */
function TextSize() {
  const { t } = useText();
  const [size, setSize] = useState(savedSize);
  return <button type="button" className="quiet-button press !w-12 shrink-0 !px-0" aria-label={`${t('Text size')}: ${size + 1}`} onClick={() => { const next = (size + 1) % SIZES.length; tick(); applySize(next, true); setSize(next); }}>Aa</button>;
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
        <Title onBack={onBack} small={[item.classTitle, t('Week {n}', { n: item.week })].join(' · ')}>{item.title}</Title>
        <section className="relative space-y-3 rounded-[1.25rem] bg-card p-5 text-center">
          {result?.passed && <Confetti />}
          <ScoreRing score={result ? result.score : item.bestScore ?? 100} passed={!result || result.passed} />
          <div>
            <p className="text-lg font-bold">{t(!result || result.passed ? 'You passed!' : 'Not yet, keep going')}</p>
            {result && <p className="text-[0.8125rem] text-soft">{t('{correct} of {total} right', { correct: result.correct, total: result.total })}</p>}
            {result && !result.passed && <p className="mt-1 text-[0.8125rem] text-soft">{t('Look at the lesson again, then try once more. You need {n}%.', { n: item.passPercent })}</p>}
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
      <Title onBack={onBack} small={[item.classTitle, t('Week {n}', { n: item.week })].join(' · ')}>{item.title}</Title>
      <div className="space-y-2">
        <p className="text-[0.8125rem] text-soft">{t('Question {n} of {total}', { n: at + 1, total: item.questions.length })}</p>
        <Bar percent={((at + 1) / item.questions.length) * 100} label={t('Question {n} of {total}', { n: at + 1, total: item.questions.length })} />
      </div>
      <fieldset key={q.id} className="slide-next space-y-3">
        <legend className="mb-4 text-lg leading-snug font-bold break-words">{q.text}</legend>
        {q.options.map((o, i) => (
          <label key={`${q.id}-${i}`} className="press flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-transparent bg-card px-3 py-2.5 has-checked:border-c-solid has-checked:bg-c-bg has-focus-visible:outline-2 has-focus-visible:outline-accent">
            <input type="radio" name={q.id} className="peer sr-only" checked={answers[q.id] === i} onChange={() => { tick(); setAnswers({ ...answers, [q.id]: i }); }} />
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[0.625rem] bg-page font-semibold text-soft transition-colors peer-checked:bg-c-solid peer-checked:text-white">{LETTERS[i]}</span>
            <span className="min-w-0 font-medium break-words">{o}</span>
          </label>
        ))}
      </fieldset>
      {at === 0 && <p className="text-[0.8125rem] text-soft">{t('You need {n}% to pass. You can try as often as you like.', { n: item.passPercent })}</p>}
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
