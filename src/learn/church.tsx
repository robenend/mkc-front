import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { seen, useSeen } from '../lib/reach';
import { videoThumb } from '../lib/video';
import { ChurchEvent, NewsItem, Sermon } from './api';
import { Drawing } from './art';
import { EventsBones, NewsBones, SermonsBones, StoryBones } from './bones';
import { errorText, Icon, LessonText, PageTitle, Problem, Title, useLoad, useText } from './kit';
import { Video } from './lesson';
import { shortDate, T } from './text';

/** "10:00 AM" in church time. */
export const eventTime = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Addis_Ababa', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
/** "128 views", when the church shows it. */
const viewsText = (t: T, views?: number) => (views ? t(views === 1 ? '{n} view' : '{n} views', { n: views.toLocaleString('en-US') }) : null);
const line = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/** Day over month, in the language's calendar. */
export function DateTile({ iso, small }: { iso: string; small?: boolean }) {
  const { lang } = useText();
  const words = shortDate(iso, lang).split(/\s+/);
  const day = words.find((w) => /^\d+$/.test(w)) ?? '';
  const month = [...(words.find((w) => !/\d/.test(w)) ?? '')].slice(0, lang === 'am' ? 4 : 3).join('');
  return <span className={`flex shrink-0 flex-col items-center justify-center bg-c-bg leading-[1.1] text-c-fg ${small ? 'h-11 w-10.5 rounded-xl' : 'h-15 w-13 rounded-[0.875rem]'}`}><span className={`font-bold ${small ? 'text-base' : 'text-[1.375rem]'}`}>{day}</span><span className={`font-semibold ${small ? 'text-[0.625rem]' : 'text-xs'}`}>{month}</span></span>;
}

/** A picture that gives way to a drawing when it is missing or does not load. */
function Picture({ src, title, index }: { src: string | null; title: string; index: number }) {
  const [bad, setBad] = useState(false);
  const [there, setThere] = useState(false);
  return src && !bad ? <><img src={src} alt="" loading="lazy" onLoad={() => setThere(true)} onError={() => setBad(true)} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${there ? '' : 'opacity-0'}`} />{!there && <span aria-hidden className="bone absolute inset-0" />}</>
    : <span aria-hidden className={`c${index % 5} absolute inset-0 flex items-center justify-center bg-c-bg`}><Drawing title={title} index={index} className="h-[56%]" /></span>;
}

const None = () => { const { t } = useText(); return <p className="rounded-2xl bg-card p-6 text-center text-soft">{t('Nothing here yet.')}</p>; };

export function SermonsPage() {
  const { t, lang } = useText();
  const { data, error, load } = useLoad<{ items: Sermon[] }>(`/public/sermons?lang=${lang}`, true);
  if (!data && !error) return <SermonsBones />;
  return (
    <>
      <PageTitle>{t('Sermons')}</PageTitle>
      {!data ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : !data.items.length ? <None /> : (
        <div className="space-y-4.5">
          {data.items.map((s, i) => (
            <Link key={s.id} to={`/learn/sermons/${s.slug}`} className="press block">
              <span className="relative block aspect-[2.05] overflow-hidden rounded-[1.25rem]"><Picture src={s.imageUrl ?? videoThumb(s.videoUrl)} title={s.title} index={i} /><span className="absolute bottom-3.5 left-3.5 flex h-11 w-11 items-center justify-center rounded-[0.9375rem] bg-brand text-white"><Icon name={s.videoUrl ? 'play' : 'mic'} size={17} /></span></span>
              <span className="mt-2.5 block text-base leading-snug font-bold break-words">{s.title}</span>
              <span className="block text-xs text-soft">{line(s.speaker?.name, shortDate(s.preachedOn, lang), viewsText(t, s.views))}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

export function SermonPage({ onBack }: { onBack: () => void }) {
  const { t, lang } = useText();
  const { slug = '' } = useParams();
  const { data: s, error, load } = useLoad<Sermon>(`/public/sermons/${encodeURIComponent(slug)}?lang=${lang}`, true);
  useSeen('Sermon', s?.id, true);
  if (!s) return error ? <><Title onBack={onBack}>{t('Sermons')}</Title><Problem error={errorText(error, t)} onRetry={() => void load()} /></> : <StoryBones onBack={onBack} />;
  return (
    <>
      <Title onBack={onBack} small={line(s.speaker?.name, shortDate(s.preachedOn, lang), viewsText(t, s.views))}>{s.title}</Title>
      {s.videoUrl && <Video url={s.videoUrl} onPlay={() => seen('Sermon', s.id, 'play', true)} />}
      {s.audioUrl && <audio onPlay={() => seen('Sermon', s.id, 'play', true)} controls preload="none" src={s.audioUrl} className="w-full" />}
      {s.scripture && <p className="c0 flex items-center gap-3 rounded-2xl bg-c-bg px-3.5 py-3"><span className="text-c-fg"><Icon name="open" size={22} /></span><span><span className="block text-xs text-c-ink">{t('Read in your Bible')}</span><span className="block text-[0.9375rem] font-bold">{s.scripture}</span></span></p>}
      {s.description && <article className="c0"><LessonText text={s.description} /></article>}
    </>
  );
}

/** The page's name and the way to the events. */
export function NewsHead() {
  const { t } = useText();
  return <div className="flex items-center justify-between"><PageTitle>{t('News')}</PageTitle><Link to="/learn/events" className="press flex min-h-11 items-center gap-1.5 rounded-[0.875rem] bg-card px-3.5 text-[0.8125rem] font-semibold"><Icon name="calendar" size={16} /> {t('Events')}</Link></div>;
}

export function NewsList() {
  const { t, lang } = useText();
  const { data, error, load } = useLoad<{ items: NewsItem[] }>(`/public/news?lang=${lang}`, true);
  const [lead, ...rest] = data?.items ?? [];
  const about = (n: NewsItem) => line(shortDate(n.publishAt ?? n.createdAt, lang), viewsText(t, n.views));
  if (!data && !error) return <NewsBones head={<NewsHead />} />;
  return (
    <>
      <NewsHead />
      {!data ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : !lead ? <None /> : (
        <>
          <Link to={`/learn/news/${lead.slug}`} className="press block overflow-hidden rounded-[1.25rem] bg-card">
            <span className="relative block aspect-[2.1]"><Picture src={lead.imageUrl} title={lead.title} index={3} /></span>
            <span className="block p-3.5"><span className="block text-base leading-snug font-bold break-words">{lead.title}</span>{lead.excerpt && <span className="mt-1 line-clamp-2 text-[0.8125rem] text-soft">{lead.excerpt}</span>}<span className="mt-1.5 block text-xs text-soft">{about(lead)}</span></span>
          </Link>
          {rest.length > 0 && (
            <ul className="divide-y divide-line rounded-2xl bg-card px-3">
              {rest.map((n, i) => (
                <li key={n.id}><Link to={`/learn/news/${n.slug}`} className="press flex min-h-19 items-center gap-3 py-2.5">
                  <span className="relative h-13.5 w-16 shrink-0 overflow-hidden rounded-xl"><Picture src={n.imageUrl} title={n.title} index={i} /></span>
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 leading-snug font-semibold break-words">{n.title}</span><span className="block text-xs text-soft">{about(n)}</span></span>
                </Link></li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

export function NewsPage({ onBack }: { onBack: () => void }) {
  const { t, lang } = useText();
  const { slug = '' } = useParams();
  const { data: n, error, load } = useLoad<NewsItem>(`/public/news/${encodeURIComponent(slug)}?lang=${lang}`, true);
  useSeen('NewsPost', n?.id, true);
  if (!n) return error ? <><Title onBack={onBack}>{t('News')}</Title><Problem error={errorText(error, t)} onRetry={() => void load()} /></> : <StoryBones onBack={onBack} />;
  return (
    <>
      <Title onBack={onBack} small={line(shortDate(n.publishAt ?? n.createdAt, lang), viewsText(t, n.views))}>{n.title}</Title>
      {n.imageUrl && <div className="relative aspect-video overflow-hidden rounded-[1.25rem]"><Picture src={n.imageUrl} title={n.title} index={3} /></div>}
      {(n.body ?? n.excerpt) && <article className="c0"><LessonText text={(n.body ?? n.excerpt)!} /></article>}
    </>
  );
}

export function EventsPage({ onBack }: { onBack: () => void }) {
  const { t, lang } = useText();
  const { data, error, load } = useLoad<{ items: ChurchEvent[] }>(`/public/events?lang=${lang}`, true);
  if (!data && !error) return <EventsBones onBack={onBack} />;
  return (
    <>
      <Title onBack={onBack} small={t('What is coming up at church')}>{t('Events')}</Title>
      {!data ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : !data.items.length ? <None />
        : <div className="space-y-2.5">{data.items.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}</div>}
    </>
  );
}

/** Everything about an event is on its card, so it counts as seen once it has been on screen. */
function EventCard({ event: e, index }: { event: ChurchEvent; index: number }) {
  const { t } = useText();
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([x]) => setVisible(x.isIntersecting), { threshold: 0.6 });
    if (ref.current) watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  useSeen('Event', visible ? e.id : null, true);
  const text = e.description ?? e.summary;
  return (
    <article ref={ref} className={`c${[4, 0, 1][index % 3]} overflow-hidden rounded-[1.25rem] bg-card`}>
      {index === 0 && e.imageUrl && <div className="relative aspect-[2.3]"><Picture src={e.imageUrl} title={e.title} index={index} /></div>}
      <div className="flex gap-3.5 p-3.5">
        <DateTile iso={e.startsAt} />
        <div className="min-w-0 flex-1">
          <h2 className="text-base leading-snug font-bold break-words">{e.title}</h2>
          <p className="text-[0.8125rem] text-soft">{line(eventTime(e.startsAt), e.location, viewsText(t, e.views))}</p>
          {text && <p className="mt-1.5 text-[0.8125rem] whitespace-pre-line">{text}</p>}
        </div>
      </div>
    </article>
  );
}
