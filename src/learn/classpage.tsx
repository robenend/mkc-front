import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { ClassView } from './api';
import { StepTile } from './art';
import { Bar, Confetti, CrossProgress, errorText, Icon, Problem, Title, useLoad, useText, Waiting } from './kit';
import { buzz, tick } from './telegram';
import { shortDate } from './text';

/** A class: how far they are, the weeks to choose from, and that week's lessons as picture tiles. */
export function ClassPage({ id, onBack, onItem }: { id: string; onBack: () => void; onItem: (id: string) => void }) {
  const { t, lang } = useText();
  const { data: c, error, load } = useLoad<ClassView>(`/classes/${id}?lang=${lang}`, true);
  const [chosen, setChosen] = useState<number | null>(null);
  const [hint, setHint] = useState('');
  const [shaken, setShaken] = useState('');
  const chips = useRef<HTMLDivElement>(null);
  const now = c ? Math.max(0, c.weeks.findIndex((w) => w.items.some((i) => i.id === c.nextId))) : 0;
  const week = chosen ?? now;
  useEffect(() => { if (!hint) return; const x = setTimeout(() => { setHint(''); setShaken(''); }, 2600); return () => clearTimeout(x); }, [hint]);
  useEffect(() => { const el = chips.current?.children[week] as HTMLElement | undefined; if (el) chips.current!.scrollTo({ left: el.offsetLeft - 80, behavior: 'smooth' }); }, [week, c?.id]);
  // A shared link to a class they have not joined yet: the home page offers it.
  if (error?.status === 404) return <Navigate to="/learn" replace state={{ shared: id }} />;
  if (!c) return <><Title onBack={onBack}>{t('My classes')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  const coming = c.weeks.find((w) => !w.started);
  const finished = c.total > 0 && c.finished === c.total;
  const w = c.weeks[week];
  const next = c.closed ? undefined : c.weeks.flatMap((x) => x.items).find((i) => i.id === c.nextId);
  const before = c.weeks.slice(0, week).reduce((n, x) => n + x.items.length, 0);
  const opens = w && !w.started && w.opensAt ? t('Opens {date}', { date: shortDate(w.opensAt, lang) }) : '';
  return (
    <>
      <Title onBack={onBack} small={c.leader ? t('Led by {name}', { name: c.leader }) : undefined}>{c.title}</Title>
      <section className="relative rounded-3xl text-white">
        <span aria-hidden className="hero absolute inset-0 overflow-hidden rounded-3xl">{c.imageUrl && <img src={c.imageUrl} alt="" className="h-full w-full object-cover opacity-35" />}</span>
        {finished && <Confetti />}
        <div className="relative space-y-4 p-5">
          <div className="flex items-center gap-4">
            <CrossProgress percent={c.percent} size={84} onDark />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-4xl leading-none font-bold tabular-nums">{c.percent}%</p>
              <p className="text-sm text-white/85">{finished ? t('You finished the class!') : t('{done} of {total} done', { done: c.finished, total: c.total })}</p>
            </div>
          </div>
          {next ? (
            <button type="button" onClick={() => onItem(next.id)} className="press flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-4 py-2.5 text-left text-[#0b1e38]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Icon name="play" size={16} /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[#5a677a]">{t(c.finished ? 'Continue' : 'Start')}</span><span className="block truncate font-bold">{next.title}</span></span>
              <Icon name="next" size={18} />
            </button>
          ) : (
            <p className="text-sm text-white/85">
              {finished ? t('Well done. You can open any lesson again.') : c.closed ? t('This class has ended') : coming?.opensAt ? <>{c.finished > 0 && <b className="text-white">{t('You are up to date!')} </b>}{t('The next week opens {date}.', { date: shortDate(coming.opensAt, lang) })}</> : null}
            </p>
          )}
        </div>
      </section>
      {c.finished === 0 && c.description && <p className="whitespace-pre-line text-soft">{c.description}</p>}

      {c.weeks.length > 1 && (
        <div ref={chips} role="tablist" aria-label={t('Weeks')} className="shelf relative -mx-4 flex gap-2 overflow-x-auto px-4">
          {c.weeks.map((x, i) => {
            const done = x.items.length > 0 && x.items.every((k) => k.done);
            return (
              <button key={x.id} type="button" role="tab" aria-selected={i === week} onClick={() => { tick(); setChosen(i); }} className={`press flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 font-semibold ${i === week ? 'bg-text text-page' : 'border border-line bg-card'}`}>
                {(done || !x.started) && <span className={done ? (i === week ? '' : 'text-[#e09e1f]') : 'opacity-60'}><Icon name={done ? 'check' : 'lock'} size={15} /></span>}{t('Week {n}', { n: i + 1 })}
              </button>
            );
          })}
        </div>
      )}
      {w && (
        <section key={w.id} className="slide-next space-y-4">
          <div>
            <h2 className="text-xl leading-snug font-bold break-words">{w.title}</h2>
            {(opens || w.summary) && <p className="mt-1 text-sm whitespace-pre-line text-soft">{[opens, w.summary].filter(Boolean).join(' · ')}</p>}
            <div className="mt-3"><Bar percent={w.items.length ? (w.items.filter((i) => i.done).length / w.items.length) * 100 : 0} label={w.title} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {w.items.map((item, i) => {
              const wide = i === w.items.length - 1 && w.items.length % 2 === 1;
              return <StepTile key={item.id} step={item} index={before + i} next={!c.closed && item.id === c.nextId} score={item.score} wide={wide} shaking={shaken === item.id} className={wide ? 'col-span-2' : ''}
                onTap={() => { if (item.open) { tick(); onItem(item.id); } else { buzz('error'); setShaken(item.id); setHint(opens || t('Finish the lessons before this one first.')); } }} />;
            })}
          </div>
        </section>
      )}
      <p role="status" className={`fixed inset-x-0 bottom-32 z-30 mx-auto w-fit max-w-[85%] rounded-full bg-text px-4 py-2 text-center text-sm font-medium text-page transition-opacity ${hint ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>{hint}</p>
    </>
  );
}
