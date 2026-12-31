import { HomeSkeleton } from '../../components/skeletons';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { CampaignSummary, EventSummary, MinistrySummary, NewsSummary, SermonSummary, sermonThumb, speakerLine, viewsText } from '../../components/cards';
import { ArrowIcon, Aurora, ClockIcon, MailIcon, PhoneIcon, PinIcon, Placeholder, PlayIcon, QUOTE, Reveal, SectionHead, SectionLabel, Star, useDarkHero } from '../../components/modern';
import { SocialLinks } from '../../components/Layout';
import { Seo } from '../../components/Seo';
import { ErrorState, Img, MapEmbed, Prose } from '../../components/ui';
import { useApi } from '../../lib/api';
import { formatClock, formatDate, formatMoney, serviceTime, locale } from '../../lib/format';
import { useI18n, useT } from '../../lib/i18n';
import { videoEmbedUrl } from '../../lib/safeUrl';
import { useSite } from '../../lib/site';

interface HomeData {
  ministries: MinistrySummary[];
  sermons: SermonSummary[];
  news: NewsSummary[];
  events: EventSummary[];
  campaigns: CampaignSummary[];
  counts?: { ministries: number; sermons: number; events: number; staff: number };
}

type ServiceTime = { day?: string | null; time?: string | null; label?: string | null };

/**
 * Home page: a full-screen hero with a live countdown to the next service, a ribbon of ministries,
 * the pastor's message, a bento grid for the story and numbers, then ministries, sermons, events,
 * campaigns and news, closing with an invitation to visit. Everything uses the wide container.
 */
export default function Home() {
  const { t } = useI18n();
  const { settings } = useSite();
  const { data, error, loading, reload } = useApi<HomeData>('/public/home');
  const org = settings?.organization;
  const home = settings?.homepage;
  const services: ServiceTime[] = (org?.serviceTimes ?? []).filter((s) => s.day || s.time);

  const stats = home?.stats?.length
    ? home.stats
    : data?.counts
      ? [
          { value: String(data.counts.ministries), label: t('ministriesCount') },
          { value: String(data.counts.sermons), label: t('sermonsCount') },
          { value: String(data.counts.events), label: t('eventsCount') },
          { value: String(data.counts.staff), label: t('staffCount') },
        ].filter((s) => s.value !== '0')
      : [];

  return (
    <>
      <Seo description={org?.tagline ?? home?.heroSubtitle} image={home?.heroImageUrl} />
      <Hero services={services} />
      <Ribbon words={data?.ministries.map((m) => m.name) ?? []} />

      {home?.presidentMessage && <PastorMessage />}
      {(home?.historySummary || stats.length > 0) && <StoryBento stats={stats} />}

      {loading && <div className="container-page"><HomeSkeleton /></div>}
      {error && <div className="container-page py-8"><ErrorState error={error} onRetry={reload} /></div>}

      {data && data.ministries.length > 0 && <Ministries items={data.ministries} />}
      {data && data.sermons.length > 0 && <Sermons items={data.sermons} />}
      {data && data.events.length > 0 && <Events items={data.events} />}
      {data && <Campaigns items={data.campaigns} />}
      {data && data.news.length > 0 && <News items={data.news} />}
      <Invitation />
    </>
  );
}

/* ── Hero ──────────────────────────────────────────────────────────────────────────────────── */

function Hero({ services }: { services: ServiceTime[] }) {
  const { t: tr } = useT();
  useDarkHero();
  const { t } = useI18n();
  const { settings } = useSite();
  const org = settings?.organization;
  const home = settings?.homepage;
  const title = home?.heroTitle || org?.name || '';
  const showParent = !!org?.parentName && org.parentName !== title;
  // The last word of the title gets the gradient, e.g. "Meserete Kristos *Church*".
  const words = title.trim().split(/\s+/);
  const lead = words.length > 1 ? words.slice(0, -1).join(' ') : '';
  const last = words[words.length - 1] ?? '';

  return (
    <section className="relative isolate overflow-hidden bg-ink-950 text-white">
      {home?.heroImageUrl ? (
        <>
          <Img src={home.heroImageUrl} alt={home.heroImageAlt ?? ''} eager className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/80 to-ink-950/30" aria-hidden />
        </>
      ) : (
        <Aurora />
      )}
      {/* Fine grid that fades out towards the edges. */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" aria-hidden />

      <div className="container-page grid min-h-[min(100svh,62rem)] items-center gap-12 pt-32 pb-16 sm:pt-36 sm:pb-20 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p className="reveal is-in inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.07] py-1.5 pr-4 pl-2 font-display text-xs font-medium tracking-wide text-white/90 backdrop-blur-md">
            <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[0.625rem] font-bold tracking-[0.15em] text-ink-950 uppercase">{t('welcome')}</span>
            {showParent ? org!.parentName : t('everyoneWelcome')}
          </p>
          <h1 className="mt-7 font-display text-5xl leading-[1.02] font-semibold tracking-[-0.03em] text-balance sm:text-6xl lg:text-7xl 2xl:text-[6.5rem]">
            {lead && <>{lead} </>}
            <span className="text-gradient">{last}</span>
          </h1>
          {(home?.heroSubtitle || org?.tagline) && (
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl">{home?.heroSubtitle || org?.tagline}</p>
          )}
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link to="/contact" className="group inline-flex items-center gap-3 rounded-full bg-white py-2 pr-2 pl-6 font-display text-sm font-semibold text-ink-950 shadow-[0_10px_40px_-10px_rgba(255,255,255,0.5)] transition hover:shadow-[0_10px_50px_-8px_rgba(255,255,255,0.7)]">
              {t('planVisit')}
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-white transition-transform group-hover:translate-x-0.5 group-hover:-rotate-45"><ArrowIcon /></span>
            </Link>
            <Link to="/sermons" className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/5 px-6 py-3 font-display text-sm font-semibold text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/10">
              <PlayIcon className="h-4 w-4 text-gold-400" /> {t('watchSermons')}
            </Link>
          </div>
          {services.length > 0 && (
            <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-6">
              {services.slice(0, 4).map((s, i) => (
                <li key={i}>
                  <p className="text-[0.6875rem] font-semibold tracking-[0.16em] text-white/45 uppercase">{s.day && tr(s.day)}</p>
                  <p className="mt-1 font-display text-lg font-semibold">{serviceTime(s.time)}</p>
                  {s.label && <p className="text-xs text-white/55">{s.label}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="relative lg:col-span-5">
          <div className="relative mx-auto w-full max-w-md space-y-5 lg:mr-0">
            <NextService services={services} />
            {home?.heroVerse && (
              <figure className="relative rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-7 backdrop-blur-xl sm:p-8">
                <svg viewBox="0 0 32 32" className="absolute top-6 right-6 h-10 w-10 text-white/10" fill="currentColor" aria-hidden><path d={QUOTE} /></svg>
                <blockquote className="font-display text-lg leading-snug font-medium text-white/90 sm:text-xl">{home.heroVerse}</blockquote>
                {home.heroVerseRef && (
                  <figcaption className="mt-5 flex items-center gap-3 text-sm font-semibold tracking-wide text-gold-400">
                    <span className="h-px w-8 bg-gold-400/70" aria-hidden /> {home.heroVerseRef}
                  </figcaption>
                )}
              </figure>
            )}
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 lg:block" aria-hidden>
        <div className="flex h-10 w-6 justify-center rounded-full border border-white/25 pt-2">
          <span className="h-2 w-1 animate-bounce rounded-full bg-white/60" />
        </div>
      </div>
    </section>
  );
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** Next start time of a weekly service such as "Sunday" + "7:30 AM", or null when it can't be read. */
function nextOccurrence(s: ServiceTime, now: Date): Date | null {
  const day = DAYS.findIndex((d) => (s.day ?? '').toLowerCase().includes(d));
  const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i.exec(s.time ?? '');
  if (day < 0 || !m) return null;
  let h = Number(m[1]) % 24;
  const min = Number(m[2] ?? 0);
  const ap = m[3]?.toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  const d = new Date(now);
  d.setHours(h, min, 0, 0);
  d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7));
  // Still "happening" for 90 minutes after it starts; after that, next week.
  if (d.getTime() + 90 * 60_000 < now.getTime()) d.setDate(d.getDate() + 7);
  return d;
}

/** Glass card with a live countdown to the next service. Hidden when the times can't be read. */
function NextService({ services }: { services: ServiceTime[] }) {
  const { t: tr } = useT();
  const { t } = useI18n();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const upcoming = services
    .map((s) => ({ s, at: nextOccurrence(s, now) }))
    .filter((x): x is { s: ServiceTime; at: Date } => !!x.at)
    .sort((a, b) => a.at.getTime() - b.at.getTime())[0];
  if (!upcoming) return null;

  const diff = upcoming.at.getTime() - now.getTime();
  const live = diff <= 0;
  const secs = Math.max(0, Math.floor(diff / 1000));
  const parts = [
    { v: Math.floor(secs / 86400), l: t('daysShort') },
    { v: Math.floor((secs % 86400) / 3600), l: t('hoursShort') },
    { v: Math.floor((secs % 3600) / 60), l: t('minutesShort') },
    { v: secs % 60, l: t('secondsShort') },
  ];

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-gradient-to-br from-white/[0.14] to-white/[0.04] p-7 shadow-2xl shadow-ink-950/50 backdrop-blur-xl sm:p-8">
      <div className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-brand-600/40 blur-3xl" aria-hidden />
      <div className="flex items-center justify-between gap-4">
        <p className="flex items-center gap-2 font-display text-xs font-semibold tracking-[0.16em] text-white/60 uppercase">
          <span className="relative flex h-2 w-2">
            <span className={`ping-soft absolute inset-0 rounded-full ${live ? 'bg-emerald-400' : 'bg-gold-400'}`} />
            <span className={`relative h-2 w-2 rounded-full ${live ? 'bg-emerald-400' : 'bg-gold-400'}`} />
          </span>
          {live ? t('happeningNow') : t('nextService')}
        </p>
        <p className="text-xs text-white/50">{upcoming.s.day && tr(upcoming.s.day)}</p>
      </div>
      <p className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{serviceTime(upcoming.s.time)}</p>
      {upcoming.s.label && <p className="mt-1 text-sm text-white/65">{upcoming.s.label}</p>}
      {!live && (
        <>
          <p className="mt-6 text-[0.6875rem] font-semibold tracking-[0.16em] text-white/45 uppercase">{t('startsIn')}</p>
          <div className="mt-2 grid grid-cols-4 gap-2" role="timer" aria-live="off">
            {parts.map((p) => (
              <div key={p.l} className="rounded-2xl bg-ink-950/40 px-2 py-3 text-center ring-1 ring-white/10">
                <p className="font-display text-2xl font-semibold tabular-nums sm:text-3xl">{String(p.v).padStart(2, '0')}</p>
                <p className="mt-0.5 text-[0.625rem] font-medium tracking-wider text-white/50 uppercase">{p.l}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ── Ribbon ───────────────────────────────────────────────────────────────────────────────── */

function Ribbon({ words }: { words: string[] }) {
  const { t } = useI18n();
  const list = words.length >= 3 ? words : [t('sermons'), t('ministries'), t('events'), t('prayer'), t('giving'), t('news')];
  const row = [...list, ...list, ...list];
  return (
    <div className="marquee relative overflow-hidden bg-brand-700 py-5 text-white" aria-hidden>
      <div className="marquee-track flex w-max">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {row.map((w, i) => (
              <span key={i} className="flex items-center font-display text-xl font-semibold tracking-tight whitespace-nowrap sm:text-2xl">
                <span className={i % 2 ? 'text-white' : 'text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.85)]'}>{w}</span>
                <Star className="mx-8 h-4 w-4 text-gold-400" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Pastor's message ─────────────────────────────────────────────────────────────────────── */

function PastorMessage() {
  const { t } = useI18n();
  const { settings } = useSite();
  const home = settings?.homepage;
  if (!home) return null; // the page content can arrive before the settings
  const message = home.presidentMessage!;
  const embed = videoEmbedUrl(home.presidentVideoUrl);
  const shortMessage = message.length > 700 ? message.slice(0, 700) + '…' : message;
  const [first, ...rest] = shortMessage.split(/\n\s*\n/);

  return (
    <section className="py-20 sm:py-28">
      <Reveal className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <SectionLabel n="01">{t('welcome')}</SectionLabel>
          <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">{t('messageFrom')}</h2>
          {home.presidentPhotoUrl ? (
            <div className="relative mt-10 max-w-sm">
              <div className="absolute -inset-3 -z-10 rotate-3 rounded-[2rem] bg-gradient-to-br from-brand-700 to-gold-400 opacity-90" aria-hidden />
              <Img src={home.presidentPhotoUrl} alt={home.presidentName ?? ''} className="aspect-[4/5] w-full rounded-[1.75rem] object-cover shadow-2xl" />
            </div>
          ) : null}
          {home.presidentName && (
            <div className="mt-8 flex items-center gap-4">
              {!home.presidentPhotoUrl && (
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 font-display text-lg font-semibold text-white shadow-lg shadow-brand-700/30" aria-hidden>
                  {initialsOf(home.presidentName)}
                </span>
              )}
              <div>
                <p className="font-display text-lg font-semibold text-ink-950">{home.presidentName}</p>
                {home.presidentTitle && <p className="text-sm text-slate-500">{home.presidentTitle}</p>}
              </div>
            </div>
          )}
        </div>
        <div className="lg:col-span-8">
          <div className="relative">
            <svg viewBox="0 0 32 32" className="absolute -top-14 -left-14 -z-10 h-24 w-24 text-brand-700/[0.07]" fill="currentColor" aria-hidden><path d={QUOTE} /></svg>
            <p className="font-display text-2xl leading-[1.35] font-medium tracking-tight text-balance text-ink-950 sm:text-3xl lg:text-[2.5rem]">{first}</p>
          </div>
          {rest.length > 0 && <Prose text={rest.join('\n\n')} className="mt-8 max-w-3xl text-lg leading-relaxed [&_p]:text-slate-600" />}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/about#pastor" className="btn-primary px-6 py-3">{t('readMore')} <ArrowIcon /></Link>
            <Link to="/giving" className="btn-secondary px-6 py-3">{t('giveNow')}</Link>
          </div>
          {embed && (
            <div className="mt-12 aspect-video overflow-hidden rounded-[1.75rem] bg-ink-900 shadow-2xl">
              <iframe src={embed} title={`${t('messageFrom')} (video)`} className="h-full w-full" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
            </div>
          )}
        </div>
      </Reveal>
    </section>
  );
}

/* ── Story and numbers ────────────────────────────────────────────────────────────────────── */

const STAT_STYLES = [
  'bg-gradient-to-br from-brand-600 to-brand-900 text-white',
  'bg-white text-ink-950 ring-1 ring-slate-200',
  'bg-gold-400 text-ink-950',
  'bg-ink-800 text-white',
];
/** Column/row spans so any number of stats fills the 2×2 area beside the story card. */
const STAT_SPANS: Record<number, string[]> = {
  1: ['lg:col-span-2 lg:row-span-2'],
  2: ['lg:col-span-2', 'lg:col-span-2'],
  3: ['lg:col-span-2', '', ''],
  4: ['', '', '', ''],
};

function StoryBento({ stats }: { stats: { value: string; label: string }[] }) {
  const { t } = useI18n();
  const { settings } = useSite();
  const home = settings?.homepage;
  if (!home) return null;
  const shown = stats.slice(0, 4);
  const story = home.historySummary;

  return (
    <section className="bg-slate-50 py-20 sm:py-28">
      <div className="container-page">
        <div className={`grid gap-4 sm:grid-cols-2 lg:auto-rows-[minmax(13rem,auto)] lg:grid-cols-4 ${story ? '' : ''}`}>
          {story && (
            <Reveal className={`relative isolate flex flex-col justify-end overflow-hidden rounded-[2rem] bg-ink-950 p-8 text-white sm:col-span-2 sm:p-10 lg:p-12 ${shown.length ? 'lg:row-span-2' : 'lg:col-span-4'}`}>
              {home.aboutImageUrl ? (
                <>
                  <Img src={home.aboutImageUrl} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/80 to-ink-950/20" aria-hidden />
                </>
              ) : (
                <div className="absolute inset-0 -z-10" aria-hidden>
                  <div className="aurora absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brand-700/50 blur-[90px]" />
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.08)_1px,transparent_0)] [background-size:22px_22px]" />
                </div>
              )}
              <SectionLabel n="02" light>{t('aboutUs')}</SectionLabel>
              <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">{t('ourStory')}</h2>
              <Prose text={story} className="mt-6 line-clamp-[8] max-w-2xl text-base leading-relaxed sm:text-lg [&_p]:text-white/75" />
              <Link to="/about" className="group mt-8 inline-flex w-fit items-center gap-3 font-display text-sm font-semibold text-white">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink-950 transition-transform group-hover:-rotate-45"><ArrowIcon /></span>
                {t('learnMore')}
              </Link>
            </Reveal>
          )}
          {shown.map((s, i) => (
            <Reveal key={i} delay={(i + 1) * 90} className={`group relative flex min-h-48 flex-col justify-between overflow-hidden rounded-[2rem] p-7 transition-transform duration-500 hover:-translate-y-1 sm:p-8 ${STAT_STYLES[i % STAT_STYLES.length]} ${story ? STAT_SPANS[shown.length][i] : ''}`}>
              <Star className="h-6 w-6 opacity-60 transition-transform duration-700 group-hover:rotate-180" />
              <div>
                <p className="font-display text-5xl font-semibold tracking-[-0.04em] sm:text-6xl"><CountUp value={s.value} /></p>
                <p className="mt-2 text-sm font-medium opacity-75">{s.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Ministries ───────────────────────────────────────────────────────────────────────────── */

/** Bento spans by count, so the grid is always full on large screens. */
function ministrySpan(n: number, i: number) {
  if (n === 1) return 'lg:col-span-4 lg:row-span-2';
  if (n === 2) return 'lg:col-span-2 lg:row-span-2';
  if (i === 0) return 'lg:col-span-2 lg:row-span-2';
  if (n === 3) return 'lg:col-span-2';
  if (n === 4 && i === 1) return 'lg:col-span-2';
  return '';
}

function Ministries({ items }: { items: MinistrySummary[] }) {
  const { t } = useI18n();
  const shown = items.slice(0, 5);
  return (
    <section className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHead n="03" eyebrow={t('ministries')} title={t('ourMinistries')} to="/ministries" linkLabel={t('viewAll')} />
        <div className="grid gap-4 sm:grid-cols-2 lg:auto-rows-[17rem] lg:grid-cols-4">
          {shown.map((m, i) => {
            const big = i === 0 || shown.length <= 2;
            return (
              <Reveal key={m.id} delay={i * 80} className={`min-h-72 lg:min-h-0 ${ministrySpan(shown.length, i)}`}>
                <Link to={`/ministries/${m.slug}`} className="group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-[2rem] bg-ink-900 p-7 text-white sm:p-8">
                  {m.imageUrl ? (
                    <Img src={m.imageUrl} alt={m.imageAlt} className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  ) : (
                    <div className="absolute inset-0 -z-20"><Placeholder index={i} letter={m.name} big={big} /></div>
                  )}
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-transparent" aria-hidden />
                  <span className="absolute top-6 right-6 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur-md transition duration-300 group-hover:-rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-ink-950" aria-hidden>
                    <ArrowIcon />
                  </span>
                  <span className="mb-3 font-display text-xs font-semibold tracking-[0.2em] text-gold-400">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className={`font-display font-semibold tracking-tight ${big ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'}`}>{m.name}</h3>
                  {m.summary && (
                    <p className={`mt-2 max-w-lg text-sm leading-relaxed text-white/75 ${big ? 'line-clamp-3 sm:text-base' : 'line-clamp-2 lg:max-h-0 lg:opacity-0 lg:transition-all lg:duration-500 lg:group-hover:max-h-16 lg:group-hover:opacity-100'}`}>
                      {m.summary}
                    </p>
                  )}
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── Sermons ──────────────────────────────────────────────────────────────────────────────── */

function Sermons({ items }: { items: SermonSummary[] }) {
  const { t } = useI18n();
  const [featured, ...others] = items;
  const thumb = sermonThumb(featured);
  return (
    <section className="relative isolate overflow-hidden bg-ink-950 py-20 text-white sm:py-28">
      <div className="absolute inset-0 -z-10" aria-hidden>
        <div className="aurora-slow absolute -bottom-40 -left-40 h-[36rem] w-[36rem] rounded-full bg-brand-800/40 blur-[120px]" />
      </div>
      <div className="container-page">
        <SectionHead n="04" eyebrow={t('sermons')} title={t('recentSermons')} to="/sermons" linkLabel={t('viewAll')} light />
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <Reveal className="min-w-0 lg:col-span-7">
            <Link to={`/sermons/${featured.slug}`} className="group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-[2rem] p-7 sm:aspect-[16/9] sm:p-10">
              {thumb ? (
                <Img src={thumb} alt={featured.imageUrl ? featured.imageAlt : ''} className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              ) : (
                <div className="absolute inset-0 -z-20"><Placeholder letter={featured.title} big /></div>
              )}
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" aria-hidden />
              <span className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center" aria-hidden>
                <span className="ping-soft absolute h-20 w-20 rounded-full bg-white/40" />
                <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white text-brand-700 shadow-2xl transition-transform duration-300 group-hover:scale-110">
                  <PlayIcon className="ml-1 h-8 w-8" />
                </span>
              </span>
              <span className="mb-4 w-fit rounded-full bg-gold-400 px-3 py-1 font-display text-[0.6875rem] font-bold tracking-[0.14em] text-ink-950 uppercase">{t('latestMessage')}</span>
              <h3 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">{featured.title}</h3>
              <p className="mt-3 text-sm text-white/70 sm:text-base">{[featured.scripture, speakerLine(featured.speaker), formatDate(featured.preachedOn), viewsText(featured.views)].filter(Boolean).join('  ·  ')}</p>
            </Link>
          </Reveal>
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
            {others.map((s, i) => {
              const th = sermonThumb(s);
              return (
                <Reveal key={s.id} delay={(i + 1) * 100} className="min-w-0">
                  <Link to={`/sermons/${s.slug}`} className="group flex items-center gap-5 rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4 transition hover:border-white/25 hover:bg-white/[0.08]">
                    <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-ink-700 to-brand-900 sm:w-40">
                      {th && <Img src={th} alt="" className="h-full w-full object-cover" />}
                      <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-brand-700 transition group-hover:scale-110"><PlayIcon className="ml-0.5 h-4 w-4" /></span>
                      </span>
                    </div>
                    <div className="min-w-0">
                      {s.category && <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-gold-400 uppercase">{s.category.name}</p>}
                      <h3 className="mt-1 font-display text-lg leading-snug font-semibold group-hover:text-gold-400">{s.title}</h3>
                      <p className="mt-1 truncate text-sm text-white/55">{[speakerLine(s.speaker), formatDate(s.preachedOn), viewsText(s.views)].filter(Boolean).join(' · ')}</p>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
            <Reveal delay={300} className="mt-auto">
              <Link to="/sermons" className="group flex items-center justify-between rounded-[1.5rem] bg-white p-5 pl-6 font-display font-semibold text-ink-950 transition hover:bg-gold-400">
                {t('watchSermons')}
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-950 text-white transition-transform group-hover:-rotate-45"><ArrowIcon /></span>
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Events ───────────────────────────────────────────────────────────────────────────────── */

function Events({ items }: { items: EventSummary[] }) {
  const { t: tr } = useT();
  const { t } = useI18n();
  return (
    <section className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHead n="05" eyebrow={t('events')} title={t('upcomingEvents')} to="/events" linkLabel={t('viewAll')} />
        <ul className="border-b border-slate-200">
          {items.map((e, i) => {
            const d = new Date(e.startsAt);
            return (
              <Reveal as="li" key={e.id} delay={i * 80} className="border-t border-slate-200">
                <Link to={`/events/${e.slug}`} className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 py-7 sm:gap-10 sm:py-9">
                  <div className="w-20 sm:w-28">
                    <p className="font-display text-5xl leading-none font-semibold tracking-[-0.04em] text-ink-950 transition-colors group-hover:text-brand-700 sm:text-7xl">{String(d.getDate()).padStart(2, '0')}</p>
                    <p className="mt-2 text-xs font-semibold tracking-[0.16em] text-slate-500 uppercase">{d.toLocaleString(locale(), { month: 'short', year: 'numeric' })}</p>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-semibold tracking-tight text-ink-950 transition-transform duration-300 group-hover:translate-x-1 sm:text-3xl">
                      {e.title}
                      {e.cancelled && <span className="badge ml-3 bg-red-100 align-middle text-red-800">{tr('Cancelled')}</span>}
                    </h3>
                    <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-500 sm:text-base">
                      <span className="inline-flex items-center gap-1.5"><ClockIcon className="h-4 w-4 text-brand-700" />{d.toLocaleString(locale(), { weekday: 'long' })}, {formatClock(d)}</span>
                      {e.location && <span className="inline-flex items-center gap-1.5"><PinIcon className="h-4 w-4 text-brand-700" />{e.location}</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-6">
                    {e.imageUrl && <Img src={e.imageUrl} alt={e.imageAlt} className="hidden h-24 w-36 rounded-2xl object-cover opacity-0 transition duration-500 group-hover:opacity-100 lg:block" />}
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 text-ink-950 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white sm:h-14 sm:w-14" aria-hidden>
                      <ArrowIcon />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ── Campaigns ────────────────────────────────────────────────────────────────────────────── */

function Campaigns({ items }: { items: CampaignSummary[] }) {
  const { t: tr } = useT();
  const { t } = useI18n();
  const { settings } = useSite();
  if (items.length === 0) {
    return (
      <section className="pb-20 sm:pb-28">
        <Reveal className="container-page">
          <div className="relative isolate overflow-hidden rounded-[2rem] px-8 py-14 text-white sm:px-14">
            <Aurora tone="brand" />
            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div>
                <p className="font-display text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">{t('supportMission')}</p>
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-5xl">{t('giving')}</h2>
                <p className="mt-4 max-w-xl text-lg text-white/75">{settings?.homepage.givingCallToAction || tr('Your generosity supports the ministry and mission of the church.')}</p>
              </div>
              <Link to="/giving" className="btn-light shrink-0 px-7 py-3.5">{t('giveNow')} <ArrowIcon /></Link>
            </div>
          </div>
        </Reveal>
      </section>
    );
  }
  return (
    <section className="bg-slate-50 py-20 sm:py-28">
      <div className="container-page">
        <SectionHead n="06" eyebrow={t('supportMission')} title={t('ourCampaigns')} to="/giving" linkLabel={t('giveNow')} />
        <div className={`grid gap-5 ${items.length === 1 ? 'max-w-2xl' : items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'}`}>
          {items.map((c, i) => {
            const goal = c.goalAmount ? Number(c.goalAmount) : null;
            const pct = goal && c.raised !== null ? Math.min(100, Math.round((c.raised / goal) * 100)) : null;
            return (
              <Reveal key={c.id} delay={i * 90}>
                <article className="group flex h-full flex-col overflow-hidden rounded-[2rem] bg-white ring-1 ring-slate-200/80 transition duration-500 hover:-translate-y-1 hover:shadow-2xl hover:shadow-ink-900/10">
                  {c.imageUrl && <Img src={c.imageUrl} alt={c.imageAlt} className="aspect-[16/9] w-full object-cover" />}
                  <div className="flex flex-1 flex-col p-7 sm:p-9">
                    <h3 className="font-display text-2xl font-semibold tracking-tight text-ink-950">
                      <Link to={`/giving/${c.slug}`} className="hover:text-brand-700">{c.title}</Link>
                    </h3>
                    {c.summary && <p className="mt-3 text-slate-600">{c.summary}</p>}
                    <div className="mt-auto pt-8">
                      {pct !== null && goal && (
                        <>
                          <div className="flex items-end justify-between gap-4">
                            <p className="font-display text-3xl font-semibold tracking-tight text-ink-950">{formatMoney(c.raised!, c.currency)}</p>
                            <p className="font-display text-sm font-semibold text-brand-700">{pct}%</p>
                          </div>
                          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={tr('Progress of {name}', { name: c.title })}>
                            <div className="h-full rounded-full bg-gradient-to-r from-brand-700 via-brand-600 to-gold-400" style={{ width: `${Math.max(pct, 2)}%` }} />
                          </div>
                          <p className="mt-3 text-sm text-slate-500">
                            {[tr('of {goal}', { goal: formatMoney(goal, c.currency) }), c.endsAt && tr('Ends {date}', { date: formatDate(c.endsAt) })].filter(Boolean).join(' · ')}
                          </p>
                        </>
                      )}
                      <Link to={`/giving/${c.slug}`} className="group/btn mt-7 flex items-center justify-between rounded-full bg-ink-950 py-2 pr-2 pl-6 font-display text-sm font-semibold text-white transition hover:bg-brand-700">
                        {t('giveNow')}
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-950 transition-transform group-hover/btn:-rotate-45"><ArrowIcon /></span>
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── News ─────────────────────────────────────────────────────────────────────────────────── */

function News({ items }: { items: NewsSummary[] }) {
  const { t } = useI18n();
  const [lead, ...others] = items;
  const meta = (n: NewsSummary) => [n.category?.name, formatDate(n.publishAt ?? n.createdAt), viewsText(n.views)].filter(Boolean).join(' · ');
  return (
    <section className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHead n="07" eyebrow={t('news')} title={t('latestNews')} to="/news" linkLabel={t('viewAll')} />
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="min-w-0 lg:col-span-6">
            <Link to={`/news/${lead.slug}`} className="group block">
              <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem]">
                {lead.imageUrl ? (
                  <Img src={lead.imageUrl} alt={lead.imageAlt} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                ) : (
                  <Placeholder index={2} letter={lead.title} big />
                )}
              </div>
              <p className="mt-6 text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">{meta(lead)}</p>
              <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink-950 group-hover:text-brand-700 sm:text-3xl">{lead.title}</h3>
              {lead.excerpt && <p className="mt-3 line-clamp-2 max-w-2xl text-lg text-slate-600">{lead.excerpt}</p>}
            </Link>
          </Reveal>
          <div className="min-w-0 divide-y divide-slate-200 lg:col-span-6">
            {others.map((n, i) => (
              <Reveal key={n.id} delay={(i + 1) * 100}>
                <Link to={`/news/${n.slug}`} className="group flex gap-5 py-6 first:pt-0">
                  <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-2xl sm:w-28">
                    {n.imageUrl ? <Img src={n.imageUrl} alt={n.imageAlt} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <Placeholder index={i} letter={n.title} />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-slate-500 uppercase">{meta(n)}</p>
                    <h3 className="mt-2 font-display text-lg leading-snug font-semibold text-ink-950 group-hover:text-brand-700 sm:text-xl">{n.title}</h3>
                    {n.excerpt && <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{n.excerpt}</p>}
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Closing invitation ───────────────────────────────────────────────────────────────────── */

function Invitation() {
  const { t: tr } = useT();
  const { t } = useI18n();
  const { settings } = useSite();
  const org = settings?.organization;
  const hasMap = org?.latitude != null && org?.longitude != null;
  const contacts = [
    org?.phone && { label: t('callUs'), icon: <PhoneIcon />, value: org.phone, href: `tel:${org.phone.replace(/\s/g, '')}` },
    org?.email && { label: t('emailUs'), icon: <MailIcon />, value: org.email, href: `mailto:${org.email}` },
    org?.address && { label: t('findUs'), icon: <PinIcon />, value: org.address },
  ].filter(Boolean) as { label: string; icon: ReactNode; value: string; href?: string }[];

  return (
    <section className="pb-20 sm:pb-28">
      <Reveal className="container-page">
        <div className="relative isolate overflow-hidden rounded-[2.5rem] px-7 py-14 text-white sm:px-12 sm:py-20 lg:px-16">
          <Aurora />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" aria-hidden />
          <div className={`grid items-center gap-12 ${hasMap || contacts.length ? 'lg:grid-cols-2 lg:gap-16' : ''}`}>
            <div>
              <p className="font-display text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">{t('getInTouch')}</p>
              <h2 className="mt-4 font-display text-4xl leading-[1.05] font-semibold tracking-[-0.03em] sm:text-6xl">
                <span className="text-gradient">{t('comeAsYouAre')}</span>
              </h2>
              <p className="mt-6 max-w-lg text-lg text-white/70">{t('contactText')}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link to="/contact" className="group inline-flex items-center gap-3 rounded-full bg-white py-2 pr-2 pl-6 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400">
                  {t('planVisit')}
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-white transition-transform group-hover:-rotate-45"><ArrowIcon /></span>
                </Link>
                <Link to="/prayer" className="inline-flex items-center rounded-full border border-white/25 px-6 py-3 font-display text-sm font-semibold transition hover:border-white/50 hover:bg-white/10">{t('prayer')}</Link>
              </div>
              <div className="mt-10"><SocialLinks tone="dark" /></div>
            </div>
            {(hasMap || contacts.length > 0) && (
              <div className="space-y-4">
                {hasMap && (
                  <div className="overflow-hidden rounded-[1.75rem] ring-1 ring-white/15">
                    <MapEmbed lat={org!.latitude!} lng={org!.longitude!} title={tr('Map to {church}', { church: org!.name })} />
                  </div>
                )}
                <div className={`grid gap-3 ${hasMap ? 'sm:grid-cols-2' : ''}`}>
                  {contacts.map((c) => {
                    const body = (
                      <>
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-gold-400">{c.icon}</span>
                        <span className="min-w-0">
                          <span className="block text-[0.6875rem] font-semibold tracking-[0.14em] text-white/50 uppercase">{c.label}</span>
                          <span className="mt-0.5 block font-medium break-words">{c.value}</span>
                        </span>
                      </>
                    );
                    const cls = `flex items-center gap-4 rounded-[1.25rem] border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md transition ${hasMap && c.href === undefined ? 'sm:col-span-2' : ''}`;
                    return c.href ? (
                      <a key={c.label} href={c.href} className={`${cls} hover:border-white/30 hover:bg-white/10`}>{body}</a>
                    ) : (
                      <div key={c.label} className={cls}>{body}</div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ── Shared pieces ────────────────────────────────────────────────────────────────────────── */

/** "Rev. Abebe Kebede" → "AK": the first letters of the first and last words that start with a letter. */
function initialsOf(name: string) {
  const words = name.split(/\s+/).filter((w) => /^\p{L}/u.test(w) && !/\.$/.test(w));
  return ((words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}

/** Counts up to a leading number ("1,200+" → 0…1200 then "+") when scrolled into view. */
function CountUp({ value }: { value: string }) {
  const m = /^(\d[\d,]*)(.*)$/.exec(value);
  const target = m ? Number(m[1].replace(/,/g, '')) : NaN;
  const [n, setN] = useState(Number.isFinite(target) && target <= 100000 ? 0 : target);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!Number.isFinite(target) || target > 100000 || !ref.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(target); return; }
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / 1400);
        setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target]);
  if (!m) return <>{value}</>;
  const shown = m[1].includes(',') ? n.toLocaleString() : String(n);
  return <span ref={ref} aria-label={value}><span aria-hidden>{shown}{m[2]}</span></span>;
}
