import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { ClassView, ItemRow, Me } from './api';
import { Corner, Tile } from './art';
import { ClassBones } from './bones';
import { Bar, Confetti, errorText, Icon, Problem, Title, useLoad, useText } from './kit';
import { buzz, tick } from './telegram';
import { shortDate } from './text';

/** One lesson or quiz in the week's list. The next one stands out; locked ones are outlines. */
function Step({ item, next, shaking, onTap }: { item: ItemRow; next: boolean; shaking: boolean; onTap: () => void }) {
  const { t } = useText();
  const quiz = item.kind === 'QUIZ';
  const note = quiz ? (item.score !== null ? t('Best score {n}%', { n: item.score }) : item.open ? t('Quiz') : t('Opens after the lessons before it')) : item.passage ?? t('Lesson');
  return (
    <button type="button" aria-disabled={!item.open} aria-current={next ? 'step' : undefined} onClick={onTap}
      className={`press flex w-full items-center gap-3 px-3 text-left ${shaking ? 'shake' : ''} ${next ? 'min-h-21 rounded-[1.125rem] bg-c-solid py-2 text-white' : item.open ? 'min-h-17 rounded-2xl bg-card py-2' : 'min-h-17 rounded-2xl border-[1.5px] border-dashed border-line py-2'}`}>
      {item.open ? <Tile title={item.title} quiz={quiz} size={next ? 'h-13 w-13 rounded-[0.9375rem]' : undefined} /> : <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.8125rem] bg-track text-soft"><Icon name="lock" size={18} /></span>}
      <span className={`min-w-0 flex-1 ${item.open ? '' : 'text-soft'}`}><span className={`line-clamp-2 leading-snug break-words ${next ? 'text-[0.9375rem] font-bold' : 'font-semibold'}`}>{item.title}</span><span className={`block truncate text-xs ${next ? '' : 'text-soft'}`}>{note}</span></span>
      {next ? <span className="flex min-h-9 shrink-0 items-center rounded-xl bg-white px-3.5 text-[0.8125rem] font-semibold text-[#0b1b33]">{t('Start')}</span> : item.done ? <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-good"><Icon name="check" size={14} /> {t('Done')}</span> : !item.open ? <span className="sr-only">{t('Locked')}</span> : null}
    </button>
  );
}

/** A class: how far they are, the weeks to choose from, and that week's lessons. */
export function ClassPage({ id, known, onBack, onItem }: { id: string; known?: Me['classes'][number]; onBack: () => void; onItem: (id: string) => void }) {
  const { t, lang } = useText();
  const { data: c, error, load } = useLoad<ClassView>(`/classes/${id}?lang=${lang}`, true);
  const [chosen, setChosen] = useState<number | null>(null);
  const [hint, setHint] = useState('');
  const [shaken, setShaken] = useState('');
  const chips = useRef<HTMLDivElement>(null);
  const now = c ? Math.max(0, c.weeks.findIndex((w) => w.items.some((i) => i.id === c.nextId))) : 0;
  const week = chosen ?? now;
  useEffect(() => { if (!hint) return; const x = setTimeout(() => { setHint(''); setShaken(''); }, 2600); return () => clearTimeout(x); }, [hint]);
  useEffect(() => { const el = chips.current?.children[week] as HTMLElement | undefined; if (el) chips.current!.scrollTo({ left: el.offsetLeft - 120, behavior: 'smooth' }); }, [week, c?.id]);
  // A shared link to a class they have not joined yet: the classes page offers it.
  if (error?.status === 404) return <Navigate to="/learn/classes" replace state={{ shared: id }} />;
  if (!c) return error ? <><Title onBack={onBack}>{t('Classes')}</Title><Problem error={errorText(error, t)} onRetry={() => void load()} /></> : <ClassBones known={known} onBack={onBack} />;
  const coming = c.weeks.find((w) => !w.started);
  const finished = c.total > 0 && c.finished === c.total;
  const w = c.weeks[week];
  const opens = w && !w.started && w.opensAt ? t('Opens {date}', { date: shortDate(w.opensAt, lang) }) : '';
  const quizzes = w?.items.filter((i) => i.kind === 'QUIZ').length ?? 0;
  const news = finished ? t('Well done. You can open any lesson again.') : c.closed ? t('This class has ended') : !c.nextId && coming?.opensAt ? t('The next week opens {date}.', { date: shortDate(coming.opensAt, lang) }) : '';
  return (
    <div className={`c${c.colour} contents`}>
      <header className="relative flex min-h-30 flex-col justify-center overflow-hidden rounded-[1.25rem] bg-c-bg p-4">
        {finished && <Confetti />}
        <Corner title={c.title} large />
        <div className="relative pr-24"><Title onBack={onBack} small={c.leader ? t('Led by {name}', { name: c.leader }) : undefined}>{c.title}</Title></div>
        <div className="relative mt-4 flex items-center gap-2.5 pr-24"><div className="max-w-44 min-w-12 flex-1"><Bar on="class" percent={c.percent} label={c.title} /></div><p className="shrink-0 text-xs font-semibold text-c-ink tabular-nums">{finished ? t('Finished') : t('{done} of {total} done', { done: c.finished, total: c.total })}</p></div>
        {news && <p className="relative mt-2.5 pr-24 text-[0.8125rem] text-c-ink">{news}</p>}
      </header>
      {c.finished === 0 && c.description && <p className="text-[0.8125rem] whitespace-pre-line text-soft">{c.description}</p>}

      {c.weeks.length > 1 && (
        <div ref={chips} role="tablist" aria-label={t('Weeks')} className="shelf relative -mx-4 flex gap-2 overflow-x-auto px-4">
          {c.weeks.map((x, i) => {
            const done = x.items.length > 0 && x.items.every((k) => k.done);
            return (
              <button key={x.id} type="button" role="tab" aria-selected={i === week} onClick={() => { tick(); setChosen(i); }} className={`press flex min-h-11 flex-1 shrink-0 items-center justify-center gap-1 rounded-[0.8125rem] px-3 text-[0.8125rem] font-semibold whitespace-nowrap ${i === week ? 'bg-text text-page' : done ? 'bg-card text-good' : 'bg-card text-soft'}`}>
                {(done || !x.started) && <Icon name={done ? 'check' : 'lock'} size={13} />}{t('Week {n}', { n: i + 1 })}
              </button>
            );
          })}
        </div>
      )}
      {w && (
        <section key={w.id} className="slide-next space-y-3">
          <div>
            <h2 className="text-base leading-snug font-bold break-words">{w.title}</h2>
            <p className="mt-0.5 text-[0.8125rem] whitespace-pre-line text-soft">{opens || w.summary || [t('{n} lessons', { n: w.items.length - quizzes }), quizzes ? t(quizzes === 1 ? 'Quiz' : '{n} quizzes', { n: quizzes }) : ''].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="space-y-2">
            {w.items.map((item) => (
              <Step key={item.id} item={item} next={!c.closed && item.id === c.nextId} shaking={shaken === item.id}
                onTap={() => { if (item.open) { tick(); onItem(item.id); } else { buzz('error'); setShaken(item.id); setHint(opens || t('Finish the lessons before this one first.')); } }} />
            ))}
          </div>
        </section>
      )}
      <p role="status" className={`fixed inset-x-0 bottom-28 z-30 mx-auto w-fit max-w-[85%] rounded-full bg-text px-4 py-2 text-center text-[0.8125rem] font-medium text-page transition-opacity ${hint ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>{hint}</p>
    </div>
  );
}
