import { Link } from 'react-router';
import { formatClock, formatDate, formatMoney, locale } from '../lib/format';
import { videoThumb } from '../lib/video';
import { ArrowIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon, Placeholder, PlayIcon } from './modern';
import { Img } from './ui';
import { useT, translate } from '../lib/i18n';

type Ref = { name: string; slug: string } | null;
/** A preacher; invited guests carry where they serve. */
export type SpeakerRef = { name: string; slug: string; title?: string | null; guest?: boolean; affiliation?: string | null } | null;

/** "Pastor Abebe" or "Pastor Abebe (guest, MKC Bole)". */
export function speakerLine(s?: SpeakerRef) {
  if (!s) return null;
  return s.guest ? `${s.name} (${[translate('guest'), s.affiliation].filter(Boolean).join(', ')})` : s.name;
}

/** "128 views", or nothing when it is hidden or nobody has opened it yet. */
export const viewsText = (views?: number) => (views ? translate(views === 1 ? '{n} view' : '{n} views', { n: views.toLocaleString('en-US') }) : null);

export interface SermonSummary {
  id: string; slug: string; title: string; preachedOn: string; scripture?: string | null; description?: string | null;
  /** Only sent when the editor chose to show it. */
  views?: number;
  audioUrl?: string | null; videoUrl?: string | null; imageUrl?: string | null; imageAlt?: string | null;
  speaker?: SpeakerRef; category?: Ref; branch?: Ref;
}
export interface EventSummary {
  id: string; slug: string; title: string; summary?: string | null; startsAt: string; endsAt?: string | null;
  views?: number;
  location?: string | null; imageUrl?: string | null; imageAlt?: string | null; cancelled?: boolean; branch?: Ref;
}
export interface NewsSummary {
  id: string; slug: string; title: string; excerpt?: string | null; imageUrl?: string | null; imageAlt?: string | null;
  views?: number;
  publishAt?: string | null; createdAt: string; category?: Ref; branch?: Ref;
}
export interface StaffSummary {
  id: string; slug: string; name: string; position: string; bio?: string | null; photoUrl?: string | null; photoAlt?: string | null;
  email?: string | null; phone?: string | null; branch?: Ref; ministry?: Ref;
}
export interface CampaignSummary {
  id: string; slug: string; title: string; summary?: string | null; imageUrl?: string | null; imageAlt?: string | null;
  goalAmount?: string | null; currency: string; endsAt?: string | null; raised: number | null; donors: number | null; branch?: Ref;
}
export interface MinistrySummary {
  id: string; slug: string; name: string; summary?: string | null; imageUrl?: string | null; imageAlt?: string | null;
}

/** Thumbnail for a sermon: its own picture, else the video's poster (YouTube, Vimeo, Dailymotion), else nothing. */
export function sermonThumb(s: SermonSummary) {
  return s.imageUrl || videoThumb(s.videoUrl);
}

/** Video-style tile with a play button, then title, scripture and preacher. */
export function SermonCard({ s }: { s: SermonSummary }) {
  const { t: tr } = useT();
  const thumb = sermonThumb(s);
  return (
    <Link to={`/sermons/${s.slug}`} className="group flex flex-col">
      <div className="relative aspect-video overflow-hidden rounded-[1.5rem] bg-ink-900">
        {thumb ? (
          <Img src={thumb} alt={s.imageUrl ? s.imageAlt : ''} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <Placeholder letter={s.title} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-ink-950/10 to-transparent" aria-hidden />
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-brand-700 shadow-xl backdrop-blur transition duration-300 group-hover:scale-110 group-hover:bg-white">
            <PlayIcon className="ml-0.5 h-6 w-6" />
          </span>
        </span>
        {s.category && <span className="absolute top-4 left-4 rounded-full bg-gold-400 px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide text-ink-950">{s.category.name}</span>}
        <span className="absolute right-4 bottom-4 flex gap-1.5">
          {s.audioUrl && <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-white backdrop-blur-md">{tr('Audio')}</span>}
          {s.videoUrl && <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-white backdrop-blur-md">{tr('Video')}</span>}
        </span>
      </div>
      <div className="pt-5">
        {s.scripture && <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">{s.scripture}</p>}
        <h3 className="mt-2 font-display text-xl leading-snug font-semibold tracking-tight text-ink-950 transition-colors group-hover:text-brand-700">{s.title}</h3>
        <p className="mt-1.5 text-sm text-slate-500">{[speakerLine(s.speaker), formatDate(s.preachedOn), viewsText(s.views)].filter(Boolean).join(' · ')}</p>
      </div>
    </Link>
  );
}

/** Compact event card: dark date block, title, time and place. */
export function EventCard({ e }: { e: EventSummary }) {
  const { t: tr } = useT();
  const d = new Date(e.startsAt);
  return (
    <Link to={`/events/${e.slug}`} className="group flex items-center gap-5 rounded-[1.75rem] bg-white p-4 ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-ink-900/10 sm:p-5">
      <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-ink-950 py-3 text-white sm:w-24" aria-hidden>
        <span className="text-[0.6875rem] font-semibold tracking-[0.16em] text-gold-400 uppercase">{d.toLocaleString(locale(), { month: 'short' })}</span>
        <span className="font-display text-3xl leading-none font-semibold tracking-tight sm:text-4xl">{d.getDate()}</span>
        <span className="mt-1 text-[0.625rem] tracking-wider text-white/50 uppercase">{d.toLocaleString(locale(), { weekday: 'short' })}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg leading-snug font-semibold text-ink-950 transition-colors group-hover:text-brand-700">
          {e.title}
          {e.cancelled && <span className="badge ml-2 bg-red-100 align-middle text-red-800">{tr('Cancelled')}</span>}
        </h3>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1.5"><ClockIcon className="h-4 w-4 text-brand-700" /><time dateTime={e.startsAt}>{formatClock(d)}</time></span>
          {e.location && <span className="inline-flex items-center gap-1.5"><PinIcon className="h-4 w-4 text-brand-700" />{e.location}</span>}
        </p>
        {e.summary && <p className="mt-1.5 line-clamp-1 text-sm text-slate-600">{e.summary}</p>}
      </div>
      <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 text-ink-950 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white sm:flex" aria-hidden>
        <ArrowIcon />
      </span>
    </Link>
  );
}

/** Large editorial row for event listings: big date, title, time and place, arrow. */
export function EventRow({ e }: { e: EventSummary }) {
  const { t: tr } = useT();
  const d = new Date(e.startsAt);
  return (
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
        {e.summary && <p className="mt-2 line-clamp-1 max-w-3xl text-slate-600">{e.summary}</p>}
      </div>
      <div className="flex items-center gap-6">
        {e.imageUrl && <Img src={e.imageUrl} alt={e.imageAlt} className="hidden h-24 w-36 rounded-2xl object-cover opacity-0 transition duration-500 group-hover:opacity-100 lg:block" />}
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300 text-ink-950 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white sm:h-14 sm:w-14" aria-hidden>
          <ArrowIcon />
        </span>
      </div>
    </Link>
  );
}

/** Article card: picture (or placeholder), category and date, title and excerpt. */
export function NewsCard({ n, big }: { n: NewsSummary; big?: boolean }) {
  const { t: tr } = useT();
  return (
    <Link to={`/news/${n.slug}`} className="group flex flex-col">
      <div className={`relative overflow-hidden rounded-[1.5rem] bg-slate-100 ${big ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}>
        {n.imageUrl ? (
          <Img src={n.imageUrl} alt={n.imageAlt} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <Placeholder letter={n.title} big={big} />
        )}
      </div>
      <p className="mt-5 text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">
        {[n.category?.name ?? tr('News'), formatDate(n.publishAt ?? n.createdAt), viewsText(n.views)].filter(Boolean).join(' · ')}
      </p>
      <h3 className={`mt-2 font-display leading-snug font-semibold tracking-tight text-ink-950 transition-colors group-hover:text-brand-700 ${big ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{n.title}</h3>
      {n.excerpt && <p className={`mt-2 text-slate-600 ${big ? 'line-clamp-3 text-lg' : 'line-clamp-2 text-sm'}`}>{n.excerpt}</p>}
    </Link>
  );
}

/** Portrait tile with the name over the photo, then a short bio. */
export function StaffCard({ s }: { s: StaffSummary }) {
  const { t: tr } = useT();
  return (
    <article className="group flex flex-col">
      <div className="relative isolate aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-ink-900">
        {s.photoUrl ? (
          <Img src={s.photoUrl} alt={s.photoAlt ?? s.name} className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 -z-10">
            <Placeholder letter={s.name} person />
          </div>
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/90 via-ink-950/20 to-transparent" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
          <p className="font-display text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">{s.position}</p>
          <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight">{s.name}</h3>
          {(s.branch || s.ministry) && <p className="mt-0.5 text-sm text-white/65">{s.branch?.name ?? s.ministry?.name}</p>}
          {(s.email || s.phone) && (
            <div className="mt-3 flex gap-2">
              {s.email && (
                <a href={`mailto:${s.email}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur-md transition hover:bg-white hover:text-ink-950" aria-label={tr('Email {name}', { name: s.name })}>
                  <MailIcon className="h-4 w-4" />
                </a>
              )}
              {s.phone && (
                <a href={`tel:${s.phone}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur-md transition hover:bg-white hover:text-ink-950" aria-label={tr('Call {name}', { name: s.name })}>
                  <PhoneIcon className="h-4 w-4" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
      {s.bio && <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-slate-600">{s.bio}</p>}
    </article>
  );
}

/** Campaign: optional picture, amount raised, gradient progress bar and a give button. */
export function CampaignCard({ c }: { c: CampaignSummary }) {
  const { t: tr } = useT();
  const goal = c.goalAmount ? Number(c.goalAmount) : null;
  const pct = goal && c.raised !== null ? Math.min(100, Math.round((c.raised / goal) * 100)) : null;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[2rem] bg-white ring-1 ring-slate-200/80 transition duration-500 hover:-translate-y-1 hover:shadow-2xl hover:shadow-ink-900/10">
      {c.imageUrl && <Img src={c.imageUrl} alt={c.imageAlt} className="aspect-[16/9] w-full object-cover" />}
      <div className="flex flex-1 flex-col p-7 sm:p-8">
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
          {pct === null && c.endsAt && <p className="text-sm text-slate-500">{tr('Ends {date}', { date: formatDate(c.endsAt) })}</p>}
          <Link to={`/giving/${c.slug}`} className="group/btn mt-7 flex items-center justify-between rounded-full bg-ink-950 py-2 pr-2 pl-6 font-display text-sm font-semibold text-white transition hover:bg-brand-700">
            {tr('Give to this campaign')}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-950 transition-transform group-hover/btn:-rotate-45"><ArrowIcon /></span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Picture tile with the name over it and an arrow that fills on hover. */
export function MinistryCard({ m, index }: { m: MinistrySummary; index?: number }) {
  return (
    <Link to={`/ministries/${m.slug}`} className="group relative isolate flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-[1.75rem] p-6 text-white sm:p-7">
      {m.imageUrl ? (
        <Img src={m.imageUrl} alt={m.imageAlt} className="absolute inset-0 -z-20 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 -z-20"><Placeholder index={index} letter={m.name} /></div>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-transparent" aria-hidden />
      <span className="absolute top-5 right-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur-md transition duration-300 group-hover:-rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-ink-950" aria-hidden>
        <ArrowIcon />
      </span>
      {index !== undefined && <span className="mb-2 font-display text-xs font-semibold tracking-[0.2em] text-gold-400">{String(index + 1).padStart(2, '0')}</span>}
      <h3 className="font-display text-2xl font-semibold tracking-tight">{m.name}</h3>
      {m.summary && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-white/75">{m.summary}</p>}
    </Link>
  );
}

/** Compact person card: small photo beside role, name, short bio and contact buttons. */
export function StaffRow({ s }: { s: StaffSummary }) {
  const { t: tr } = useT();
  return (
    <div className="flex gap-4 rounded-[1.5rem] border border-slate-200 bg-white p-4 sm:gap-5 sm:p-5">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl sm:h-24 sm:w-24">
        {s.photoUrl
          ? <Img src={s.photoUrl} alt={s.photoAlt ?? s.name} className="h-full w-full object-cover" />
          : <Placeholder letter={s.name} person />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[0.7rem] font-semibold tracking-[0.18em] text-brand-700 uppercase">{s.position}</p>
        <h3 className="mt-1 font-display text-lg font-semibold tracking-tight text-ink-950">{s.name}</h3>
        {s.bio && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">{s.bio}</p>}
        {(s.email || s.phone) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {s.email && <a href={`mailto:${s.email}`} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-ink-950 hover:text-white"><MailIcon className="h-3.5 w-3.5" /> {tr('Email')}</a>}
            {s.phone && <a href={`tel:${s.phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-ink-950 hover:text-white"><PhoneIcon className="h-3.5 w-3.5" /> {tr('Call')}</a>}
          </div>
        )}
      </div>
    </div>
  );
}



/** Leadership grid card: rounded square portrait, then role, name, ministry, bio and contact. */
export function PersonCard({ s, index = 0 }: { s: StaffSummary; index?: number }) {
  const { t: tr } = useT();
  return (
    <article className="group flex h-full flex-col rounded-[1.75rem] border border-slate-200 bg-white p-3 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/70">
      <div className="relative aspect-[5/4] overflow-hidden rounded-[1.25rem]">
        {s.photoUrl ? (
          <Img src={s.photoUrl} alt={s.photoAlt ?? s.name} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <>
            <Placeholder index={index} letter={s.name} person />
          </>
        )}
      </div>
      <div className="flex flex-1 flex-col px-3 pt-5 pb-3">
        <p className="font-display text-[0.7rem] font-semibold tracking-[0.18em] text-brand-700 uppercase">{s.position}</p>
        <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight text-ink-950">{s.name}</h3>
        {s.ministry && <Link to={`/ministries/${s.ministry.slug}`} className="mt-0.5 text-sm text-slate-500 hover:text-brand-700">{s.ministry.name}</Link>}
        {s.bio && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">{s.bio}</p>}
        {(s.email || s.phone) && (
          <div className="mt-auto flex gap-2 pt-5">
            {s.email && <a href={`mailto:${s.email}`} aria-label={tr('Email {name}', { name: s.name })} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-ink-950 hover:text-white"><MailIcon className="h-4 w-4" /></a>}
            {s.phone && <a href={`tel:${s.phone}`} aria-label={tr('Call {name}', { name: s.name })} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition hover:bg-ink-950 hover:text-white"><PhoneIcon className="h-4 w-4" /></a>}
          </div>
        )}
      </div>
    </article>
  );
}
