import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { videoThumb } from '../lib/video';
import { call, ChurchEvent, Me, NewsItem, Sermon } from './api';
import { Art, Drawing, StepTile } from './art';
import { eventTime, NewsTile, SermonTile } from './church';
import { Connect } from './connect';
import { CrossProgress, Icon, LanguageList, Problem, Sheet, Shelf, useAct, useLoad, useText } from './kit';
import { buzz, photo, tick } from './telegram';
import { Lang, LANGS, shortDate } from './text';

/** Photo or first letter. */
export function Face({ name, size = 'h-11 w-11 text-lg' }: { name: string; size?: string }) {
  const [src, setSrc] = useState(photo);
  return src ? <img src={src} alt="" onError={() => setSrc(null)} className={`${size} shrink-0 rounded-full object-cover`} />
    : <span aria-hidden className={`${size} flex shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white`}>{[...name][0]}</span>;
}

/** Large pictures to swipe through, with dots. */
function Banner({ slides }: { slides: { key: string; to: string; label: string; title: string; note: string; picture: ReactNode; extra?: ReactNode }[] }) {
  const { t } = useText();
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  return (
    <section aria-label={t('Highlights')} className="space-y-2.5">
      <div ref={track} onScroll={(e) => { const n = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (n !== at) { setAt(n); tick(); } }} className="shelf flex snap-x snap-mandatory overflow-x-auto rounded-3xl">
        {slides.map((s) => (
          <Link key={s.key} to={s.to} className="relative block h-56 w-full shrink-0 snap-start overflow-hidden text-white">
            {s.picture}
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            {s.extra}
            <span className="absolute inset-x-0 bottom-0 p-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-bold text-[#9a0827]"><Icon name="play" size={13} /> {s.label}</span>
              <span className="mt-2.5 line-clamp-2 text-xl leading-snug font-bold break-words">{s.title}</span>
              <span className="mt-0.5 block truncate text-sm text-white/85">{s.note}</span>
            </span>
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="flex justify-center gap-1.5">
          {slides.map((s, i) => <button key={s.key} type="button" aria-label={s.title} aria-current={i === at || undefined} onClick={() => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })} className="flex h-6 items-center"><span className={`h-1.5 rounded-full transition-all ${i === at ? 'w-6 bg-accent' : 'w-1.5 bg-soft/50'}`} /></button>)}
        </div>
      )}
    </section>
  );
}

export function Home({ me, lang, setLang, onConnected }: { me: Me; lang: Lang; setLang: (l: Lang) => void; onConnected: (me: Me) => void }) {
  const { t } = useText();
  const navigate = useNavigate();
  const [choosing, setChoosing] = useState(false);
  const { data: church } = useLoad<{ sermons: Sermon[]; events: ChurchEvent[]; news: NewsItem[] }>(`/public/home?lang=${lang}`, true);
  const current = me.classes.find((c) => c.nextId && !c.closed) ?? me.classes[0];
  const at = current ? current.steps.findIndex((s) => s.id === current.nextId) : -1;
  const next = at >= 0 && !current.closed ? current.steps[at] : null;
  const sermon = church?.sermons[0];
  const event = church?.events[0];
  const picture = (src: string) => <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />;
  const slides = [
    ...(current ? [{
      key: 'class', to: next ? `/learn/${current.id}/${next.id}` : `/learn/${current.id}`, label: t(next ? (current.finished ? 'Continue' : 'Start') : 'Open the class'), title: next?.title ?? current.title, note: next ? current.title : t('{done} of {total} done', { done: current.finished, total: current.total }),
      picture: current.imageUrl ? picture(current.imageUrl) : <><span aria-hidden className="hero absolute inset-0" /><Drawing title={next?.title ?? current.title} quiz={next?.kind === 'QUIZ'} index={Math.max(0, at)} className="absolute top-4 right-5 h-32 w-32" /></>,
      extra: <span className="absolute top-4 left-4 flex items-center gap-2"><CrossProgress percent={current.percent} size={52} onDark /><span className="text-2xl font-bold tabular-nums">{current.percent}%</span></span>,
    }] : []),
    ...(sermon ? [{ key: 'sermon', to: `/learn/sermons/${sermon.slug}`, label: t('Watch'), title: sermon.title, note: [sermon.speaker?.name, sermon.scripture].filter(Boolean).join(' · '), picture: (sermon.imageUrl ?? videoThumb(sermon.videoUrl)) ? picture((sermon.imageUrl ?? videoThumb(sermon.videoUrl))!) : <Art title={sermon.title} index={1} /> }] : []),
    ...(event ? [{ key: 'event', to: '/learn/events', label: t('Coming up'), title: event.title, note: `${shortDate(event.startsAt, lang)}, ${eventTime(event.startsAt)}`, picture: event.imageUrl ? picture(event.imageUrl) : <Art title={event.title} index={3} /> }] : []),
  ];

  return (
    <>
      <header className="flex items-center gap-3">
        <Link to="/learn/me" aria-label={t('Me')}><Face name={me.name} /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-soft">{me.church}</p>
          <h1 className="truncate text-xl font-bold">{t('Hello, {name}', { name: me.name })}</h1>
        </div>
        <button type="button" onClick={() => setChoosing(true)} aria-label={`${t('Language')}: ${LANGS.find((l) => l.code === lang)!.name}`} className="press flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-3.5 font-semibold"><Icon name="globe" size={17} /> {{ en: 'EN', am: 'አማ', om: 'OR' }[lang]}</button>
      </header>
      <Sheet open={choosing} onClose={() => setChoosing(false)} title={t('Language')}><LanguageList lang={lang} setLang={(l) => { tick(); setLang(l); setChoosing(false); }} /></Sheet>

      {slides.length > 0 && <Banner slides={slides} />}

      {next && (
        <Shelf title={t('Your next steps')} action={<Link to={`/learn/${current.id}`} className="flex min-h-9 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold">{t('See all')}</Link>}>
          {current.steps.slice(at, at + 6).map((s, i) => <StepTile key={s.id} step={s} index={at + i} next={i === 0} onTap={() => void navigate(s.open ? `/learn/${current.id}/${s.id}` : `/learn/${current.id}`)} className="w-40 shrink-0 snap-start scroll-ml-4" />)}
        </Shelf>
      )}
      <OpenClasses me={me} />
      {!!church?.sermons.length && (
        <Shelf title={t('Sermons')} action={<Link to="/learn/sermons" className="flex min-h-9 items-center rounded-full border border-line bg-card px-4 text-sm font-semibold">{t('See all')}</Link>}>
          {church.sermons.map((s, i) => <SermonTile key={s.id} sermon={s} index={i} className="w-64 shrink-0 snap-start scroll-ml-4" />)}
        </Shelf>
      )}
      {!!church?.news?.length && <Shelf title={t('News')}>{church.news.map((n, i) => <NewsTile key={n.id} item={n} index={i} className="w-64 shrink-0 snap-start scroll-ml-4" />)}</Shelf>}
      {!me.connected && <div className="rounded-3xl bg-card p-5"><Connect small onConnected={onConnected} /></div>}
    </>
  );
}

/** Classes they can join by themselves. */
export function OpenClasses({ me }: { me: Me }) {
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
    <section ref={box} className="space-y-3">
      <h2 className="text-lg font-bold">{t('Open to join')}</h2>
      {error && <Problem error={error} />}
      {open.map((c, i) => (
        <div key={c.id} className="overflow-hidden rounded-3xl bg-card">
          <div className="relative h-28 overflow-hidden">{c.imageUrl ? <img src={c.imageUrl} alt="" className="h-full w-full object-cover" /> : <><span aria-hidden className="hero absolute inset-0" /><span className="absolute top-3 right-5"><CrossProgress percent={100} size={84} onDark /></span></>}</div>
          <div className="space-y-3 p-4">
            <div>
              <p className="text-lg leading-snug font-bold break-words">{c.title}</p>
              <p className="text-sm text-soft">{c.weeks === 1 ? t('1 week') : t('{n} weeks', { n: c.weeks })}{c.startsOn && +new Date(c.startsOn) > Date.now() ? ` · ${t('Starts {date}', { date: shortDate(c.startsOn, lang) })}` : ''}</p>
            </div>
            {c.description && <p className="line-clamp-4 text-sm whitespace-pre-line text-soft">{c.description}</p>}
            <button type="button" className={`press ${i === 0 && !me.classes.length ? 'main-button' : 'quiet-button'}`} disabled={busy} onClick={() => void act(async () => { await call(`/classes/${c.id}/join`, {}); buzz('success'); void navigate(`/learn/${c.id}`); })}>{t('Join this class')}</button>
            {!me.connected && <p className="text-xs text-soft">{t('The class leader will see your Telegram name and your progress.')}</p>}
          </div>
        </div>
      ))}
    </section>
  );
}

/** Every class they are in, and those they can join. */
export function ClassesPage({ me }: { me: Me }) {
  const { t } = useText();
  return (
    <>
      <h1 className="text-2xl font-bold">{t('My classes')}</h1>
      {me.classes.map((c) => (
        <Link key={c.id} to={`/learn/${c.id}`} className="press flex items-center gap-4 rounded-3xl bg-card p-4">
          <CrossProgress percent={c.percent} size={60} />
          <span className="min-w-0 flex-1"><span className="block font-bold break-words">{c.title}</span><span className="block text-sm text-soft">{c.completed ? t('Finished') : c.closed ? t('This class has ended') : t('{done} of {total} done', { done: c.finished, total: c.total })}</span></span>
          <span className="text-soft"><Icon name="next" /></span>
        </Link>
      ))}
      {!me.classes.length && !me.open.length && (
        <section className="space-y-2 rounded-3xl bg-card p-6 text-center"><p className="font-semibold">{t('You are not in a class yet')}</p><p className="text-sm text-soft">{t('When a leader adds you to one, it appears here and the bot tells you.')}</p></section>
      )}
      <OpenClasses me={me} />
    </>
  );
}
