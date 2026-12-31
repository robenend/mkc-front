import { SearchSkeleton, TextSkeleton } from '../../components/skeletons';
import { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Seo } from '../../components/Seo';
import { SubmissionForm } from '../../components/SubmissionForm';
import { ArrowIcon, Aurora, ClockIcon, GridLines, PageHero, PhoneIcon, PillButton, Reveal, useDarkHero } from '../../components/modern';
import { Empty, ErrorState, Prose, fill } from '../../components/ui';
import { useApi } from '../../lib/api';
import { formatDate, serviceTime } from '../../lib/format';
import { useI18n, useT } from '../../lib/i18n';
import { useSite } from '../../lib/site';

const PRAYER_STEPS = [
  { title: 'You share', text: 'Tell us as much or as little as you like. Your name and contact details are optional.' },
  { title: 'We pray', text: 'Our pastoral team and prayer ministry pray over every request during the week.' },
  { title: 'We follow up', text: 'If you leave a way to reach you, a pastor may get in touch to pray with you or offer care.' },
];

function ShieldIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m9 12 2 2 4-4" /></svg>;
}

export function PrayerPage() {
  const { t: tr } = useT();
  const { settings } = useSite();
  const org = settings?.organization;
  // Prayer gatherings from the service times, e.g. "Wednesday · Bible study & prayer".
  const gatherings = (org?.serviceTimes ?? []).filter((t) => /pray/i.test(`${t.label ?? ''} ${t.day}`));
  return (
    <>
      <Seo title={tr('Prayer request')} description={tr('Share a prayer request with our pastoral team.')} />
      <PageHero
        overlap
        crumbs={[{ to: '/', label: tr('Home') }, { label: tr('Prayer request') }]}
        title={tr('Let us pray with you')}
        subtitle={tr('Whatever you are carrying, you do not have to carry it alone. Share your request and our pastoral team will pray for you.')}
      >
        <figure className="mt-8 max-w-xl border-l-2 border-gold-400/70 pl-5">
          <blockquote className="font-display text-lg leading-snug text-white/85">{tr('“Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.”')}</blockquote>
          <figcaption className="mt-2 text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">{tr('Philippians 4:6')}</figcaption>
        </figure>
      </PageHero>

      <div className="container-page relative z-10 -mt-20 grid gap-6 pb-16 sm:-mt-24 sm:pb-24 lg:grid-cols-12 lg:gap-8">
        <Reveal className="is-in rounded-[2rem] bg-white p-6 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 sm:p-10 lg:col-span-7 lg:self-start xl:col-span-8">
          <p className="font-display text-xs font-semibold tracking-[0.2em] text-brand-700 uppercase">{tr('Prayer request')}</p>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">{tr('Share your request')}</h2>
          <p className="mt-2 mb-8 text-slate-600">{tr('Only the message is required. You can stay anonymous.')}</p>
          <SubmissionForm type="PRAYER" />
        </Reveal>

        <div className="space-y-5 lg:col-span-5 xl:col-span-4">
          <Reveal className="is-in rounded-[2rem] border border-slate-200 bg-white p-7 sm:p-8">
            <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('What happens next')}</p>
            <ol className="mt-6 space-y-6">
              {PRAYER_STEPS.map((step, i) => (
                <li key={step.title} className="relative flex gap-4">
                  {i < PRAYER_STEPS.length - 1 && <span className="absolute top-10 bottom-[-1.25rem] left-[1.1rem] w-px bg-slate-200" aria-hidden />}
                  <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-950 font-display text-sm font-semibold text-gold-400">{i + 1}</span>
                  <div>
                    <p className="font-display font-semibold text-ink-950">{tr(step.title)}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{tr(step.text)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal className="is-in relative isolate overflow-hidden rounded-[2rem] bg-ink-950 p-7 text-white sm:p-8">
            <div className="absolute -top-20 -right-20 -z-10 h-56 w-56 rounded-full bg-brand-700/40 blur-3xl" aria-hidden />
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-gold-400 ring-1 ring-white/15"><ShieldIcon /></span>
            <h2 className="mt-5 font-display text-xl font-semibold">{tr('Kept with care')}</h2>
            <p className="mt-2 leading-relaxed text-white/70">{tr('Requests are stored securely and seen only by the pastoral staff who pray and follow up.')}</p>
            <p className="mt-3 leading-relaxed text-white/70">{fill(tr('Tick {option} and only senior pastoral staff will see it.'), { option: <span className="font-semibold text-white">{tr('“Keep this confidential”')}</span> })}</p>
          </Reveal>

          {(gatherings.length > 0 || org?.phone) && (
            <Reveal className="is-in rounded-[2rem] bg-slate-50 p-7 ring-1 ring-slate-200/70 sm:p-8">
              {gatherings.length > 0 && (
                <>
                  <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('Pray with us')}</p>
                  <ul className="mt-4 divide-y divide-slate-200">
                    {gatherings.map((t, i) => (
                      <li key={i} className="flex items-center justify-between gap-4 py-3">
                        <span>
                          <span className="font-display font-semibold text-ink-950">{tr(t.day)}</span>
                          {t.label && <span className="block text-sm text-slate-500">{t.label}</span>}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-display font-semibold text-ink-950"><ClockIcon className="h-4 w-4 text-brand-700" />{serviceTime(t.time)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {org?.phone && (
                <div className={gatherings.length ? 'mt-5 border-t border-slate-200 pt-5' : ''}>
                  <p className="text-sm text-slate-600">{tr('Need someone to talk to now?')}</p>
                  <a href={`tel:${org.phone.replace(/\s+/g, '')}`} className="mt-2 inline-flex items-center gap-2 rounded-full bg-ink-950 px-5 py-3 font-display text-sm font-semibold text-white transition hover:bg-brand-700">
                    <PhoneIcon className="h-4 w-4" /> {tr('Call {phone}', { phone: org.phone })}
                  </a>
                  {org.officeHours && <p className="mt-2 text-xs text-slate-500">{tr('Office hours: {hours}', { hours: org.officeHours })}</p>}
                </div>
              )}
            </Reveal>
          )}
        </div>
      </div>
    </>
  );
}

export function PrivacyPage() {
  const { t: tr } = useT();
  const { settings, loading } = useSite();
  const privacy = settings?.privacy;
  return (
    <>
      <Seo title={tr('Privacy policy')} />
      <PageHero eyebrow={tr('Your data')} title={tr('Privacy policy')} subtitle={privacy?.lastUpdated ? tr('Last updated {date}', { date: privacy.lastUpdated }) : undefined} size="sm" />
      <div className="container-page section">
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 rounded-3xl bg-slate-50 p-6 text-slate-700"><h2 className="font-display text-lg font-semibold text-ink-900">{tr('How we count visits')}</h2><p className="mt-2">{tr('To see what is useful, we count how often pages, sermons and news are opened, on this website and in our Telegram app. We use a random number kept in your browser. We don’t record your name, your account or your address with these counts.')}</p></div>
          {loading ? <TextSkeleton /> : privacy?.policy ? <Prose text={privacy.policy} className="text-lg leading-relaxed [&_p]:text-slate-700" /> : <Empty>{tr('The privacy policy is being prepared.')}</Empty>}
        </div>
      </div>
    </>
  );
}

interface SearchResults {
  query: string;
  sermons: { slug: string; title: string; preachedOn: string; scripture?: string | null; speaker?: { name: string } | null }[];
  news: { slug: string; title: string; excerpt?: string | null; publishAt?: string | null }[];
  events: { slug: string; title: string; startsAt: string; location?: string | null }[];
  ministries: { slug: string; name: string; summary?: string | null }[];
}

export function SearchPage() {
  const { t: tr } = useT();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const { data, error, loading, reload } = useApi<SearchResults>(q.trim().length >= 2 ? `/public/search?q=${encodeURIComponent(q)}` : null);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setParams({ q: String(new FormData(e.currentTarget).get('q') ?? '') });
  };
  const groups = data
    ? [
        { title: tr('Sermons'), items: data.sermons.map((s) => ({ to: `/sermons/${s.slug}`, title: s.title, meta: [s.speaker?.name, formatDate(s.preachedOn), s.scripture].filter(Boolean).join(' · ') })) },
        { title: tr('Events'), items: data.events.map((e) => ({ to: `/events/${e.slug}`, title: e.title, meta: [formatDate(e.startsAt), e.location].filter(Boolean).join(' · ') })) },
        { title: tr('News'), items: data.news.map((n) => ({ to: `/news/${n.slug}`, title: n.title, meta: n.excerpt ?? '' })) },
        { title: tr('Ministries'), items: data.ministries.map((m) => ({ to: `/ministries/${m.slug}`, title: m.name, meta: m.summary ?? '' })) },
      ].filter((g) => g.items.length)
    : [];
  return (
    <>
      <Seo title={q ? tr('Search: {q}', { q }) : tr('Search')} noindex />
      <PageHero eyebrow={t('search')} title={q ? tr('Results for “{q}”', { q }) : tr('Search the site')} size="sm">
        <form role="search" onSubmit={onSubmit} className="mt-8 flex max-w-2xl gap-2 rounded-full bg-white/10 p-1.5 ring-1 ring-white/20 backdrop-blur-md">
          <label htmlFor="site-search" className="sr-only">{tr('Search the site')}</label>
          <input id="site-search" name="q" type="search" defaultValue={q} key={q} className="input-search rounded-full border-transparent" placeholder={tr('Sermons, events, news, ministries')} autoFocus />
          <button className="shrink-0 rounded-full bg-white px-6 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400">{t('search')}</button>
        </form>
      </PageHero>
      <div className="container-page section">
        {!q && <p className="text-stone-600">{tr('Type at least two characters to search.')}</p>}
        {q && q.trim().length < 2 && <p className="text-stone-600">{tr('Please type at least two characters.')}</p>}
        {loading && <SearchSkeleton />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && groups.length === 0 && (
          <Empty>
            {fill(tr('Nothing found for “{q}”. Try different words, or browse {sermons}, {events} or {ministries}.'), {
              q: data.query,
              sermons: <Link className="link" to="/sermons">{tr('sermons')}</Link>,
              events: <Link className="link" to="/events">{tr('events')}</Link>,
              ministries: <Link className="link" to="/ministries">{tr('ministries')}</Link>,
            })}
          </Empty>
        )}
        <p className="sr-only" aria-live="polite">{data ? tr('{n} results', { n: groups.reduce((n, g) => n + g.items.length, 0) }) : ''}</p>
        <div className="space-y-14">
          {groups.map((g) => (
            <section key={g.title} className="grid gap-6 lg:grid-cols-12">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-950 lg:col-span-3">
                {g.title} <span className="ml-1 text-base font-medium text-slate-400">{g.items.length}</span>
              </h2>
              <ul className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-9">
                {g.items.map((i) => (
                  <li key={i.to}>
                    <Link to={i.to} className="group flex items-center justify-between gap-6 py-5">
                      <span className="min-w-0">
                        <span className="block font-display text-lg font-semibold text-ink-950 transition-colors group-hover:text-brand-700">{i.title}</span>
                        {i.meta && <span className="mt-1 line-clamp-2 block text-sm text-slate-500">{i.meta}</span>}
                      </span>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white" aria-hidden><ArrowIcon /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

export function NotFoundPage() {
  const { t: tr } = useT();
  useDarkHero();
  return (
    <>
      <Seo title={tr('Page not found')} noindex />
      <section className="relative isolate flex min-h-[85svh] items-center overflow-hidden rounded-b-[2.5rem] bg-ink-950 text-white">
        <Aurora />
        <GridLines />
        <div className="container-page py-32 text-center">
          <p className="font-display text-[8rem] leading-none font-bold tracking-[-0.06em] sm:text-[12rem]"><span className="text-gradient">404</span></p>
          <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight sm:text-5xl">{tr('Page not found')}</h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-white/65">{tr('The page you are looking for may have moved or no longer exists.')}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/"><PillButton>{tr('Go home')}</PillButton></Link>
            <Link to="/search" className="inline-flex items-center rounded-full border border-white/25 px-6 py-3 font-display text-sm font-semibold transition hover:border-white/50 hover:bg-white/10">{tr('Search')}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
