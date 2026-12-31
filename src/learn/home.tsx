import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { call, ChurchEvent, Me, NewsItem, Sermon } from './api';
import { Corner, Tile } from './art';
import { ChurchBones } from './bones';
import { DateTile, eventTime } from './church';
import { Connect } from './connect';
import { Bar, Head, Icon, LanguageList, PageTitle, Problem, Sheet, Shelf, Tabs, useAct, useLoad, useText } from './kit';
import { buzz, photo, tick } from './telegram';
import { Lang, LANGS, shortDate } from './text';

type MyClass = Me['classes'][number];

/** Photo or first letter. */
export function Face({ name, size = 'h-9 w-9 rounded-xl text-sm' }: { name: string; size?: string }) {
  const [src, setSrc] = useState(photo);
  return src ? <img src={src} alt="" onError={() => setSrc(null)} className={`${size} shrink-0 object-cover`} />
    : <span aria-hidden className={`${size} flex shrink-0 items-center justify-center bg-text font-semibold text-page`}>{[...name][0]}</span>;
}

export const SeeAll = ({ to }: { to: string }) => { const { t } = useText(); return <Link to={to} className="flex min-h-9 items-center text-[0.8125rem] font-medium text-soft">{t('See all')}</Link>; };
export const nextOf = (c: MyClass) => (c.closed ? undefined : c.steps.find((s) => s.id === c.nextId));

/** The class to go on with, large, in its own colour. */
function ContinueCard({ c }: { c: MyClass }) {
  const { t } = useText();
  const next = nextOf(c);
  return (
    <section className={`c${c.colour} relative overflow-hidden rounded-[1.25rem] bg-c-bg p-4`}>
      <Corner title={next?.title ?? c.title} quiz={next?.kind === 'QUIZ'} large />
      <div className="relative pr-24">
        <p className="line-clamp-1 text-xs font-semibold text-c-ink">{next ? c.title : t(c.completed ? 'You finished the class!' : 'You are up to date!')}</p>
        <h2 className="mt-1 line-clamp-2 text-lg leading-snug font-bold break-words">{next?.title ?? c.title}</h2>
        {next?.passage && <p className="mt-0.5 truncate text-[0.8125rem] text-c-ink">{next.passage}</p>}
      </div>
      <div className="relative mt-4 flex items-center gap-3">
        <Link to={next ? `/learn/${c.id}/${next.id}` : `/learn/${c.id}`} className="main-button press !w-auto shrink-0 !px-4.5 !text-sm">{t(next ? (c.finished ? 'Continue' : 'Start') : 'Open the class')}</Link>
        <div className="max-w-28 flex-1"><Bar on="class" percent={c.percent} label={c.title} /></div>
        <p className="shrink-0 text-xs font-semibold text-c-ink tabular-nums">{t('{done} of {total}', { done: c.finished, total: c.total })}</p>
      </div>
    </section>
  );
}

export function Home({ me, lang, setLang, onConnected }: { me: Me; lang: Lang; setLang: (l: Lang) => void; onConnected: (me: Me) => void }) {
  const { t } = useText();
  const [choosing, setChoosing] = useState(false);
  const { data: church, error: noChurch } = useLoad<{ sermons: Sermon[]; events: ChurchEvent[]; news: NewsItem[] }>(`/public/home?lang=${lang}`, true);
  const current = me.classes.find(nextOf) ?? me.classes[0];
  // The newest news and sermons together.
  const fresh = [
    ...(church?.news ?? []).map((n) => ({ key: n.id, at: n.publishAt ?? n.createdAt, to: `/learn/news/${n.slug}`, title: n.title, kind: 'News', icon: 'news' as const })),
    ...(church?.sermons ?? []).map((s) => ({ key: s.id, at: s.preachedOn, to: `/learn/sermons/${s.slug}`, title: s.title, kind: 'Sermon', icon: 'play' as const })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4);

  return (
    <>
      <header className="flex items-center gap-2.5">
        <Link to="/learn/me" aria-label={t('Me')}><Face name={me.name} /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-soft">{me.church}</p>
          <h1 className="truncate text-base leading-tight font-semibold">{t('Hello, {name}', { name: me.name })}</h1>
        </div>
        <button type="button" onClick={() => setChoosing(true)} aria-label={`${t('Language')}: ${LANGS.find((l) => l.code === lang)!.name}`} className="press flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-[0.8125rem] font-semibold"><Icon name="globe" size={16} /> {{ en: 'EN', am: 'አማ', om: 'OR' }[lang]}</button>
      </header>
      <Sheet open={choosing} onClose={() => setChoosing(false)} title={t('Language')}><LanguageList lang={lang} setLang={(l) => { tick(); setLang(l); setChoosing(false); }} /></Sheet>

      {current && <ContinueCard c={current} />}
      {me.classes.length > 1 && (
        <Shelf title={t('My classes')} action={<SeeAll to="/learn/classes" />}>
          {me.classes.map((c) => (
            <Link key={c.id} to={`/learn/${c.id}`} className={`c${c.colour} press flex h-27 w-36.5 shrink-0 snap-start flex-col justify-between rounded-2xl bg-card p-3`}>
              <span className="flex items-center justify-between"><Tile title={c.title} size="h-8.5 w-8.5 rounded-[0.6875rem]" /><span className="text-xs font-semibold text-c-ink tabular-nums">{c.completed ? <Icon name="check" size={16} /> : `${c.percent}%`}</span></span>
              <span><span className="line-clamp-2 leading-tight font-semibold break-words">{c.title}</span></span>
            </Link>
          ))}
        </Shelf>
      )}
      <OpenClasses me={me} title />
      {!church && !noChurch && <ChurchBones />}
      {!!church?.events.length && (
        <Shelf title={t('Coming up')} action={<SeeAll to="/learn/events" />}>
          {church.events.map((e, i) => (
            <Link key={e.id} to="/learn/events" className={`c${[4, 0, 1][i % 3]} press flex min-h-16 w-54 shrink-0 snap-start items-center gap-2.5 rounded-2xl bg-card px-2.5 py-2`}>
              <DateTile iso={e.startsAt} small />
              <span className="min-w-0"><span className="block truncate font-semibold">{e.title}</span><span className="block text-xs text-soft">{eventTime(e.startsAt)}</span></span>
            </Link>
          ))}
        </Shelf>
      )}
      {fresh.length > 0 && (
        <section className="space-y-1.5">
          <Head title={t('New at church')} action={<SeeAll to="/learn/news" />} />
          <ul className="divide-y divide-line rounded-2xl bg-card px-3">
            {fresh.map((f) => (
              <li key={f.key}><Link to={f.to} className="press flex min-h-15 items-center gap-3 py-2">
                <span aria-hidden className={`flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-[0.6875rem] ${f.kind === 'News' ? 'c3 bg-c-bg text-c-fg' : 'bg-text text-page'}`}><Icon name={f.icon} size={17} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{f.title}</span><span className="block text-xs text-soft">{t(f.kind)}, {shortDate(f.at, lang)}</span></span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      {!me.connected && <div className="rounded-[1.25rem] bg-card p-4"><Connect small onConnected={onConnected} /></div>}
    </>
  );
}

/** Classes they can join by themselves. */
export function OpenClasses({ me, title }: { me: Me; title?: boolean }) {
  const { t, lang } = useText();
  const navigate = useNavigate();
  const { busy, error, act } = useAct();
  // The class whose shared link was opened comes first.
  const shared = (useLocation().state as { shared?: string } | null)?.shared;
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (shared) box.current?.scrollIntoView({ block: 'center' }); }, [shared]);
  const open = [...me.open].sort((a, b) => Number(b.id === shared) - Number(a.id === shared));
  if (!open.length) return null;
  return (
    <section ref={box} className="space-y-2">
      {title && <Head title={t('Open to join')} />}
      {error && <Problem error={error} />}
      {open.map((c) => (
        <div key={c.id} className={`c${c.colour} rounded-2xl bg-card p-3`}>
          <div className="flex items-center gap-3">
            <Tile title={c.title} />
            <div className="min-w-0 flex-1"><p className="leading-snug font-semibold break-words">{c.title}</p><p className="text-xs text-soft">{c.weeks === 1 ? t('1 week') : t('{n} weeks', { n: c.weeks })}{c.startsOn && +new Date(c.startsOn) > Date.now() ? ` · ${t('Starts {date}', { date: shortDate(c.startsOn, lang) })}` : ''}</p></div>
            <button type="button" aria-label={`${t('Join this class')}: ${c.title}`} className="press min-h-11 shrink-0 rounded-[0.8125rem] bg-text px-4 text-[0.8125rem] font-semibold text-page disabled:opacity-60" disabled={busy} onClick={() => void act(async () => { await call(`/classes/${c.id}/join`, {}); buzz('success'); void navigate(`/learn/${c.id}`); })}>{t('Join')}</button>
          </div>
          {c.description && <p className="mt-2.5 line-clamp-3 text-[0.8125rem] whitespace-pre-line text-soft">{c.description}</p>}
        </div>
      ))}
      {!me.connected && <p className="text-xs text-soft">{t('The class leader will see your Telegram name and your progress.')}</p>}
    </section>
  );
}

const Nothing = ({ children }: { children: ReactNode }) => <p className="rounded-2xl bg-card p-6 text-center text-soft">{children}</p>;

/** Every class: the ones they are in, can join, and have finished. */
export function ClassesPage({ me }: { me: Me }) {
  const { t } = useText();
  const shared = (useLocation().state as { shared?: string } | null)?.shared;
  const over = me.classes.filter((c) => c.completed || c.closed);
  const mine = me.classes.filter((c) => !over.includes(c));
  const [tab, setTab] = useState<'mine' | 'open' | 'over'>(shared || (!mine.length && me.open.length) ? 'open' : !mine.length && over.length ? 'over' : 'mine');
  const count = (n: number) => (n ? ` (${n})` : '');
  const list = (classes: MyClass[]) => classes.map((c) => {
    const next = nextOf(c);
    return (
      <Link key={c.id} to={`/learn/${c.id}`} className={`c${c.colour} press relative block overflow-hidden rounded-[1.25rem] bg-c-bg p-3.5`}>
        <Corner title={c.title} />
        <span className="block pr-20 text-base leading-snug font-bold break-words">{c.title}</span>
        <span className="mt-0.5 block truncate pr-20 text-[0.8125rem] text-c-ink">{c.completed ? t('Finished') : c.closed ? t('This class has ended') : !c.finished ? t('Not started') : next ? t('Next: {title}', { title: next.title }) : t('You are up to date!')}</span>
        <span className="mt-6 flex items-center gap-2.5"><span className="flex-1"><Bar on="class" percent={c.percent} label={c.title} /></span><span className="text-xs font-semibold text-c-ink tabular-nums">{t('{done} of {total}', { done: c.finished, total: c.total })}</span></span>
      </Link>
    );
  });
  return (
    <>
      <PageTitle>{t('Classes')}</PageTitle>
      <Tabs label={t('Classes')} value={tab} onChange={(v) => { tick(); setTab(v); }} items={[{ value: 'mine', label: t('Mine') + count(mine.length) }, { value: 'open', label: t('To join') + count(me.open.length) }, { value: 'over', label: t('Finished') + count(over.length) }]} />
      <div key={tab} className="slide-next space-y-2.5">
        {tab === 'mine' && (mine.length ? list(mine) : <Nothing>{t('When a leader adds you to one, it appears here and the bot tells you.')}</Nothing>)}
        {tab === 'open' && (me.open.length ? <OpenClasses me={me} /> : <Nothing>{t('No classes to join right now')}</Nothing>)}
        {tab === 'over' && (over.length ? list(over) : <Nothing>{t('No finished classes yet')}</Nothing>)}
      </div>
    </>
  );
}
