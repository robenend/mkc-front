import { useSeen } from '../../lib/reach';
import { EventsSkeleton, NextEventSkeleton } from '../../components/skeletons';
import { BrandLoader } from '../../components/BrandLoader';
import { ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { EventCard, EventRow, EventSummary, viewsText } from '../../components/cards';
import { ArrowIcon, ClockIcon, FilterPills, MailIcon, PageHero, PhoneIcon, PinIcon, Placeholder, Reveal, SectionHead, ShareButtons } from '../../components/modern';
import { Seo } from '../../components/Seo';
import { Empty, ErrorState, Img, Pagination, Prose } from '../../components/ui';
import { Page, qs, useApi } from '../../lib/api';
import { downloadIcs, googleCalendarUrl, mapsUrl } from '../../lib/calendar';
import { formatClock, formatDateTime, serviceTime, locale } from '../../lib/format';
import { safeHref } from '../../lib/safeUrl';
import { useSite } from '../../lib/site';
import { useT } from '../../lib/i18n';

const monthKey = (iso: string) => new Date(iso).toLocaleString(locale(), { month: 'long', year: 'numeric' });

function CalendarIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
}

/** "Add to calendar": Google Calendar link and an .ics download. */
function AddToCalendar({ e, light }: { e: EventSummary & { address?: string | null }; light?: boolean }) {
  const { t: tr } = useT();
  const ev = { ...e, url: typeof window !== 'undefined' ? `${window.location.origin}/events/${e.slug}` : undefined };
  const btn = `inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-display text-xs font-semibold transition ${light ? 'bg-white/10 text-white ring-1 ring-white/15 hover:bg-white hover:text-ink-950' : 'bg-slate-100 text-ink-950 hover:bg-ink-950 hover:text-white'}`;
  return (
    <div className="flex flex-wrap gap-2">
      <a href={googleCalendarUrl(ev)} target="_blank" rel="noreferrer" className={btn}><CalendarIcon /> Google Calendar</a>
      <button type="button" onClick={() => downloadIcs(ev)} className={btn}><CalendarIcon /> {tr('Apple / Outlook (.ics)')}</button>
    </div>
  );
}

/** The next upcoming event, shown large over the bottom of the hero. */
function NextEvent({ e }: { e: EventSummary }) {
  const { t: tr } = useT();
  const d = new Date(e.startsAt);
  return (
    <Reveal className="is-in grid overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 lg:grid-cols-12">
      <Link to={`/events/${e.slug}`} className="group relative block aspect-[16/9] overflow-hidden lg:col-span-5 lg:aspect-auto lg:min-h-[20rem]">
        {e.imageUrl ? <Img src={e.imageUrl} alt={e.imageAlt} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" eager /> : <Placeholder letter={e.title} big />}
        <span className="absolute top-5 left-5 rounded-full bg-gold-400 px-3 py-1 font-display text-[0.6875rem] font-bold tracking-[0.14em] text-ink-950 uppercase">{tr('Next up')}</span>
        <span className="absolute bottom-5 left-5 flex h-20 w-20 flex-col items-center justify-center rounded-2xl bg-white text-ink-950 shadow-xl">
          <span className="text-[0.6875rem] font-bold tracking-wider text-brand-700 uppercase">{d.toLocaleString(locale(), { month: 'short' })}</span>
          <span className="font-display text-3xl leading-none font-semibold">{d.getDate()}</span>
        </span>
      </Link>
      <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
        <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">{d.toLocaleString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h2 className="mt-3 font-display text-3xl leading-tight font-semibold tracking-tight text-ink-950 sm:text-4xl">
          <Link to={`/events/${e.slug}`} className="hover:text-brand-700">{e.title}</Link>
        </h2>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-slate-600">
          <span className="inline-flex items-center gap-2"><ClockIcon className="h-4 w-4 text-brand-700" />{formatClock(d)}</span>
          {e.location && <span className="inline-flex items-center gap-2"><PinIcon className="h-4 w-4 text-brand-700" />{e.location}</span>}
        </p>
        {e.summary && <p className="mt-4 line-clamp-3 max-w-2xl leading-relaxed text-slate-600">{e.summary}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to={`/events/${e.slug}`} className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-5 py-2.5 font-display text-xs font-semibold text-white transition hover:bg-brand-700">{tr('Event details')} <ArrowIcon className="h-4 w-4" /></Link>
          <AddToCalendar e={e} />
        </div>
      </div>
    </Reveal>
  );
}

/** Regular weekly services from the site settings. */
function WeeklyGatherings() {
  const { t: tr } = useT();
  const { settings } = useSite();
  const times = settings?.organization.serviceTimes ?? [];
  if (!times.length) return null;
  return (
    <section className="container-page pb-16 sm:pb-24">
      <Reveal className="grid gap-8 rounded-[2rem] bg-slate-50 p-8 ring-1 ring-slate-200/70 sm:p-12 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-4">
          <p className="font-display text-xs font-semibold tracking-[0.2em] text-brand-700 uppercase">{tr('Every week')}</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">{tr('Regular gatherings')}</h2>
          <p className="mt-3 text-slate-600">{tr('No sign-up needed. Everyone is welcome.')}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:col-span-8 xl:grid-cols-3">
          {times.map((t, i) => (
            <li key={i} className="rounded-[1.25rem] bg-white p-5 ring-1 ring-slate-200/80">
              <p className="font-display text-2xl font-semibold tracking-tight text-ink-950">{serviceTime(t.time)}</p>
              <p className="mt-1 font-medium text-ink-950">{tr(t.day)}</p>
              {t.label && <p className="text-sm text-slate-500">{t.label}</p>}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

export function EventsPage() {
  const { t: tr } = useT();
  const [params, setParams] = useSearchParams();
  const when = params.get('when') === 'past' ? 'past' : 'upcoming';
  const page = Number(params.get('page') ?? 1);
  const { data, error, loading, reload } = useApi<Page<EventSummary>>(`/public/events${qs({ when, page })}`);
  const items = data?.items ?? [];
  const featured = when === 'upcoming' && page === 1 && items[0] && !items[0].cancelled ? items[0] : null;
  const featureLoading = loading && when === 'upcoming' && page === 1;
  const list = featured ? items.slice(1) : items;
  // Group the rows under month headings.
  const groups: { month: string; events: EventSummary[] }[] = [];
  for (const e of list) {
    const m = monthKey(e.startsAt);
    const last = groups[groups.length - 1];
    if (last?.month === m) last.events.push(e);
    else groups.push({ month: m, events: [e] });
  }
  return (
    <>
      <Seo title={tr('Events')} description={tr('Upcoming services, gatherings and events.')} />
      <PageHero
        overlap={!!featured || featureLoading}
        crumbs={[{ to: '/', label: tr('Home') }, { label: tr('Events') }]}
        title={tr('What\'s happening')}
        subtitle={tr('Gatherings, conferences and community events. Come along and bring a friend.')}
      >
        <div className="mt-10">
          <FilterPills light label={tr('Event timeframe')} value={when} onChange={(v) => setParams(v === 'past' ? { when: 'past' } : {})}
            options={[{ value: 'upcoming', label: tr('Upcoming') }, { value: 'past', label: tr('Past events') }]} />
        </div>
      </PageHero>

      {featureLoading && <div className="container-page relative z-10 -mt-24 sm:-mt-28"><NextEventSkeleton /></div>}
      {featured && <div className="container-page relative z-10 -mt-24 sm:-mt-28"><NextEvent e={featured} /></div>}

      <div className={`container-page pb-16 sm:pb-24 ${featured || featureLoading ? 'pt-16 sm:pt-20' : 'pt-16 sm:pt-24'}`}>
        {loading && <EventsSkeleton />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data?.items.length === 0 && <Empty>{when === 'past' ? tr('No past events yet.') : tr('No upcoming events are scheduled right now. Our regular gatherings are below.')}</Empty>}
        {groups.length > 0 && (
          <div className="space-y-14">
            {featured && <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('Also coming up')}</p>}
            {groups.map((g) => (
              <section key={g.month} className="grid gap-4 lg:grid-cols-12 lg:gap-10">
                <h2 className="font-display text-xl font-semibold tracking-tight text-ink-950 lg:col-span-3 lg:pt-9">
                  <span className="lg:sticky lg:top-28">{g.month}</span>
                </h2>
                <ul className="border-b border-slate-200 lg:col-span-9">
                  {g.events.map((e, i) => (
                    <Reveal as="li" key={e.id} delay={(i % 5) * 60} className="border-t border-slate-200"><EventRow e={e} /></Reveal>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => setParams({ ...(when === 'past' ? { when } : {}), page: String(p) })} label={tr('events')} />}
      </div>
      <WeeklyGatherings />
    </>
  );
}

/* ── Detail ───────────────────────────────────────────────────────────────────────────────── */

interface EventDetail extends EventSummary {
  description?: string | null; address?: string | null; registrationUrl?: string | null;
  contactEmail?: string | null; contactPhone?: string | null; seoTitle?: string | null; seoDescription?: string | null;
  ministry?: { name: string; slug: string } | null;
  more?: EventSummary[];
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 py-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-950 text-gold-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="mt-0.5 font-medium text-ink-950">{children}</div>
      </div>
    </div>
  );
}

export function EventPage() {
  const { t: tr } = useT();
  const { slug } = useParams();
  const { data: e, error, loading, reload } = useApi<EventDetail>(`/public/events/${slug}`);
  useSeen('Event', e?.id);
  if (loading) return <div className="container-page"><BrandLoader /></div>;
  if (error || !e) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  const register = safeHref(e.registrationUrl);
  const d = new Date(e.startsAt);
  const past = new Date(e.endsAt ?? e.startsAt).getTime() < Date.now();
  const where = [e.location, e.address].filter(Boolean).join(', ');
  // The summary is already in the hero: drop it from the body when the description repeats it.
  const squash = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const paras = (e.description ?? '').split(/\n\s*\n/);
  const body = e.summary && paras.length > 1 && squash(paras[0]) === squash(e.summary) ? paras.slice(1).join('\n\n') : e.description;
  return (
    <>
      <Seo title={e.seoTitle ?? e.title} description={e.seoDescription ?? e.summary} image={e.imageUrl} />
      <PageHero crumbs={[{ to: '/', label: tr('Home') }, { to: '/events', label: tr('Events') }, { label: e.title }]} title={e.title} subtitle={e.summary} size="sm" overlap={!!e.imageUrl}>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-3 rounded-2xl bg-white/10 py-2 pr-4 pl-2 ring-1 ring-white/15 backdrop-blur-md">
            <span className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-white text-ink-950">
              <span className="text-[0.5625rem] font-bold tracking-wider text-brand-700 uppercase">{d.toLocaleString(locale(), { month: 'short' })}</span>
              <span className="font-display text-lg leading-none font-semibold">{d.getDate()}</span>
            </span>
            <span className="font-display text-sm font-semibold">{d.toLocaleString(locale(), { weekday: 'long' })}, {formatClock(d)}</span>
          </span>
          {e.location && <span className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15 backdrop-blur-md"><PinIcon className="h-4 w-4 text-gold-400" />{e.location}</span>}
          {!!e.views && <span className="rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15 backdrop-blur-md">{viewsText(e.views)}</span>}
          {e.cancelled && <span className="rounded-full bg-red-100 px-4 py-2 text-sm font-semibold text-red-800">{tr('This event has been cancelled')}</span>}
          {!e.cancelled && past && <span className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white">{tr('This event has ended')}</span>}
        </div>
      </PageHero>

      <div className={`container-page relative z-10 grid gap-12 pb-16 sm:pb-24 lg:grid-cols-12 lg:gap-14 ${e.imageUrl ? '-mt-24 sm:-mt-28' : 'pt-16 sm:pt-24'}`}>
        <article className="min-w-0 lg:col-span-8">
          {e.imageUrl && (
            <Reveal className="is-in mb-12 overflow-hidden rounded-[2rem] shadow-2xl shadow-ink-950/30">
              <Img src={e.imageUrl} alt={e.imageAlt} className="aspect-[16/9] w-full object-cover" eager />
            </Reveal>
          )}
          <div className="max-w-3xl 2xl:max-w-[56rem]">
            {body ? (
              <Prose text={body} className="text-lg leading-relaxed 2xl:text-[1.2rem] [&_p]:text-slate-700 [&_p:first-child]:font-display [&_p:first-child]:text-2xl [&_p:first-child]:leading-snug [&_p:first-child]:font-medium [&_p:first-child]:tracking-tight [&_p:first-child]:text-ink-950 sm:[&_p:first-child]:text-[1.75rem]" />
            ) : (
              <p className="font-display text-2xl leading-snug font-medium tracking-tight text-ink-950">{e.summary ?? tr('Join us for this gathering. Everyone is welcome.')}</p>
            )}
            {!e.cancelled && !past && (
              <div className="mt-12 rounded-[1.75rem] bg-slate-50 p-6 ring-1 ring-slate-200/70 sm:p-8">
                <p className="font-display text-lg font-semibold text-ink-950">{tr('Save the date')}</p>
                <p className="mt-1 mb-5 text-sm text-slate-600">{tr('Add this event to your calendar so you don\'t miss it.')}</p>
                <AddToCalendar e={e} />
              </div>
            )}
            <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-display text-sm font-semibold text-ink-950">{tr('Invite a friend')}</p>
              <ShareButtons title={e.title} />
            </div>
          </div>
        </article>

        <aside className="lg:col-span-4">
          <div className="space-y-4 lg:sticky lg:top-28">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6">
              <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('Event details')}</p>
              <div className="mt-2 divide-y divide-slate-100">
                <Detail icon={<ClockIcon className="h-5 w-5" />} label={tr('When')}>
                  <time dateTime={e.startsAt}>{formatDateTime(e.startsAt)}</time>
                  {e.endsAt && <span className="block text-sm font-normal text-slate-500">{tr('until')} <time dateTime={e.endsAt}>{formatDateTime(e.endsAt)}</time></span>}
                </Detail>
                {where && (
                  <Detail icon={<PinIcon className="h-5 w-5" />} label={tr('Where')}>
                    {e.location && <p>{e.location}</p>}
                    {e.address && <p className="text-sm font-normal text-slate-500">{e.address}</p>}
                    <a href={mapsUrl(where)} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">{tr('Get directions')} <ArrowIcon className="h-3.5 w-3.5 -rotate-45" /></a>
                  </Detail>
                )}
                {e.ministry && (
                  <Detail icon={<span className="font-display text-sm font-bold">M</span>} label={tr('Hosted by')}>
                    <Link className="hover:text-brand-700" to={`/ministries/${e.ministry.slug}`}>{e.ministry.name}</Link>
                  </Detail>
                )}
                {(e.contactEmail || e.contactPhone) && (
                  <Detail icon={e.contactEmail ? <MailIcon className="h-5 w-5" /> : <PhoneIcon className="h-5 w-5" />} label={tr('Questions?')}>
                    {e.contactEmail && <a className="block break-all hover:text-brand-700" href={`mailto:${e.contactEmail}`}>{e.contactEmail}</a>}
                    {e.contactPhone && <a className="block hover:text-brand-700" href={`tel:${e.contactPhone}`}>{e.contactPhone}</a>}
                  </Detail>
                )}
              </div>
            </div>
            {register && !e.cancelled && !past && (
              <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-ink-950 p-6 text-white">
                <div className="absolute -top-20 -right-20 -z-10 h-56 w-56 rounded-full bg-brand-700/40 blur-3xl" aria-hidden />
                <p className="font-display text-lg font-semibold">{tr('Registration is open')}</p>
                <p className="mt-1 text-sm text-white/65">{tr('Please sign up so we can prepare for you.')}</p>
                <a href={register} className="group mt-5 flex items-center justify-between rounded-full bg-white py-2 pr-2 pl-6 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400" target="_blank" rel="noreferrer">
                  {tr('Register now')}
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-white transition-transform group-hover:-rotate-45"><ArrowIcon className="h-4 w-4" /></span>
                </a>
              </div>
            )}
          </div>
        </aside>
      </div>

      {(e.more?.length ?? 0) > 0 && (
        <section className="container-page pb-16 sm:pb-24">
          <div className="border-t border-slate-200 pt-16 sm:pt-20">
            <SectionHead eyebrow={tr('Don\'t miss')} title={tr('More events')} to="/events" linkLabel={tr('All events')} size="md" />
            <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {e.more!.map((m) => <EventCard key={m.id} e={m} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
