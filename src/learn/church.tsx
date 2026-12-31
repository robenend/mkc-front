import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { videoThumb } from '../lib/video';
import { seen, useSeen } from '../lib/reach';
import { ChurchEvent, NewsItem, Sermon } from './api';
import { Art } from './art';
import { errorText, Icon, LessonText, Problem, Title, useLoad, useText, Waiting } from './kit';
import { Video } from './lesson';
import { shortDate, T } from './text';

/** "10:00 AM" in church time. */
export const eventTime = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Addis_Ababa', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

/** "128 views", when the church shows it. */
const viewsText = (t: T, views?: number) => (views ? t(views === 1 ? '{n} view' : '{n} views', { n: views.toLocaleString('en-US') }) : null);

/** A picture that gives way to a drawing when it is missing or does not load. */
function Picture({ src, title, index }: { src: string | null; title: string; index: number }) {
  const [bad, setBad] = useState(false);
  return src && !bad ? <img src={src} alt="" loading="lazy" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" /> : <Art title={title} index={index} />;
}

export function SermonTile({ sermon: s, index, className = '' }: { sermon: Sermon; index: number; className?: string }) {
  const { t, lang } = useText();
  return (
    <Link to={`/learn/sermons/${s.slug}`} className={`press block ${className}`}>
      <span className="relative block aspect-video overflow-hidden rounded-2xl bg-card">
        <Picture src={s.imageUrl ?? videoThumb(s.videoUrl)} title={s.title} index={index} />
        <span className="absolute right-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white"><Icon name={s.videoUrl ? 'play' : 'mic'} size={17} /></span>
      </span>
      <span className="mt-2 line-clamp-2 leading-snug font-bold break-words">{s.title}</span>
      <span className="block truncate text-sm text-soft">{[s.speaker?.name, shortDate(s.preachedOn, lang), viewsText(t, s.views)].filter(Boolean).join(' · ')}</span>
    </Link>
  );
}

export function SermonsPage() {
  const { t, lang } = useText();
  const { data, error, load } = useLoad<{ items: Sermon[] }>(`/public/sermons?lang=${lang}`, true);
  return (
    <>
      <h1 className="text-2xl font-bold">{t('Sermons')}</h1>
      {!data ? (error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />)
        : data.items.length ? <div className="grid gap-6 sm:grid-cols-2">{data.items.map((s, i) => <SermonTile key={s.id} sermon={s} index={i} />)}</div>
        : <p className="rounded-3xl bg-card p-6 text-center text-soft">{t('Nothing here yet.')}</p>}
    </>
  );
}

export function SermonPage({ onBack }: { onBack: () => void }) {
  const { t, lang } = useText();
  const { slug = '' } = useParams();
  const { data: s, error, load } = useLoad<Sermon>(`/public/sermons/${encodeURIComponent(slug)}?lang=${lang}`, true);
  useSeen('Sermon', s?.id, true);
  if (!s) return <><Title onBack={onBack}>{t('Sermons')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  return (
    <>
      <Title onBack={onBack} small={[s.speaker?.name, shortDate(s.preachedOn, lang), viewsText(t, s.views)].filter(Boolean).join(' · ')}>{s.title}</Title>
      {s.videoUrl && <Video url={s.videoUrl} onPlay={() => seen('Sermon', s.id, 'play', true)} />}
      {s.audioUrl && <audio onPlay={() => seen('Sermon', s.id, 'play', true)} controls preload="none" src={s.audioUrl} className="w-full" />}
      {s.scripture && <p className="flex items-center gap-4 rounded-3xl bg-navy p-5 text-white"><span className="text-[#f2b544]"><Icon name="book" size={24} /></span><span><span className="block text-sm text-white/75">{t('Read in your Bible')}</span><span className="block text-lg font-bold">{s.scripture}</span></span></p>}
      {s.description && <article className="rounded-3xl bg-card p-5"><LessonText text={s.description} /></article>}
    </>
  );
}

export function EventsPage() {
  const { t, lang } = useText();
  const { data, error, load } = useLoad<{ items: ChurchEvent[] }>(`/public/events?lang=${lang}`, true);
  return (
    <>
      <h1 className="text-2xl font-bold">{t('Events')}</h1>
      {!data ? (error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />)
        : !data.items.length ? <p className="rounded-3xl bg-card p-6 text-center text-soft">{t('Nothing here yet.')}</p>
        : data.items.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
    </>
  );
}

/** Everything about an event is on its card, so it counts as seen once it has been on screen. */
function EventCard({ event: e, index: i }: { event: ChurchEvent; index: number }) {
  const { t, lang } = useText();
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([x]) => setVisible(x.isIntersecting), { threshold: 0.6 });
    if (ref.current) watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  useSeen('Event', visible ? e.id : null, true);
  return (
          <article ref={ref} className="overflow-hidden rounded-3xl bg-card">
            <div className="relative h-44"><Picture src={e.imageUrl} title={e.title} index={i} /></div>
            <div className="space-y-2 p-5">
              <h2 className="text-lg leading-snug font-bold break-words">{e.title}</h2>
              <p className="flex items-center gap-2 text-sm font-semibold text-accent"><Icon name="calendar" size={16} /> {shortDate(e.startsAt, lang)}, {eventTime(e.startsAt)}</p>
              {e.location && <p className="flex items-center gap-2 text-sm text-soft"><Icon name="pin" size={16} /> {e.location}</p>}
              {!!e.views && <p className="text-sm text-soft">{viewsText(t, e.views)}</p>}
              {(e.description ?? e.summary) && <p className="pt-1 whitespace-pre-line">{e.description ?? e.summary}</p>}
            </div>
          </article>
  );
}

export function NewsTile({ item: n, index, className = '' }: { item: NewsItem; index: number; className?: string }) {
  const { t, lang } = useText();
  return (
    <Link to={`/learn/news/${n.slug}`} className={`press block ${className}`}>
      <span className="relative block aspect-video overflow-hidden rounded-2xl bg-card"><Picture src={n.imageUrl} title={n.title} index={index} /></span>
      <span className="mt-2 line-clamp-2 leading-snug font-bold break-words">{n.title}</span>
      <span className="block truncate text-sm text-soft">{[shortDate(n.publishAt ?? n.createdAt, lang), viewsText(t, n.views)].filter(Boolean).join(' · ')}</span>
    </Link>
  );
}

export function NewsPage({ onBack }: { onBack: () => void }) {
  const { t, lang } = useText();
  const { slug = '' } = useParams();
  const { data: n, error, load } = useLoad<NewsItem>(`/public/news/${encodeURIComponent(slug)}?lang=${lang}`, true);
  useSeen('NewsPost', n?.id, true);
  if (!n) return <><Title onBack={onBack}>{t('News')}</Title>{error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <Waiting />}</>;
  return (
    <>
      <Title onBack={onBack} small={[shortDate(n.publishAt ?? n.createdAt, lang), viewsText(t, n.views)].filter(Boolean).join(' · ')}>{n.title}</Title>
      {n.imageUrl && <div className="relative aspect-video overflow-hidden rounded-3xl"><Picture src={n.imageUrl} title={n.title} index={0} /></div>}
      {(n.body ?? n.excerpt) && <article className="rounded-3xl bg-card p-5"><LessonText text={(n.body ?? n.excerpt)!} /></article>}
    </>
  );
}
