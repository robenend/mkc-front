import { useSeen } from '../../lib/reach';
import { MinistriesSkeleton } from '../../components/skeletons';
import { BrandLoader } from '../../components/BrandLoader';
import { Link, useParams } from 'react-router';
import { EventCard, EventSummary, MinistrySummary, NewsCard, NewsSummary, SermonCard, SermonSummary, StaffRow, StaffSummary } from '../../components/cards';
import { ArrowIcon, Aurora, ClockIcon, MailIcon, PageHero, Placeholder, QUOTE, Reveal, SectionHead, SectionLabel } from '../../components/modern';
import { Seo } from '../../components/Seo';
import { Empty, ErrorState, Img, Pagination, Prose, usePageParam } from '../../components/ui';
import { Page, qs, useApi } from '../../lib/api';
import { useT } from '../../lib/i18n';

/* ── Listing ──────────────────────────────────────────────────────────────────────────────── */

/** Picture-first tile, like the head office ministries page: photo, then the name and a short line. */
function MinistryTile({ m, index }: { m: MinistrySummary; index: number }) {
  return (
    <Link to={`/ministries/${m.slug}`} className="group flex h-full flex-col">
      <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[1.75rem] bg-slate-100">
        {m.imageUrl ? (
          <Img src={m.imageUrl} alt={m.imageAlt} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <Placeholder index={index} letter={m.name} />
        )}
        <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 font-display text-xs font-semibold tracking-[0.15em] text-ink-950 backdrop-blur">
          {String(index + 1).padStart(2, '0')}
        </span>
      </div>
      <div className="flex flex-1 items-start justify-between gap-4 px-1 pt-5">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink-950 transition group-hover:text-brand-700 sm:text-2xl">{m.name}</h2>
          {m.summary && <p className="mt-2 line-clamp-2 leading-relaxed text-slate-600">{m.summary}</p>}
        </div>
        <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white" aria-hidden>
          <ArrowIcon />
        </span>
      </div>
    </Link>
  );
}

/** Closing band shared by both pages. */
function InvolvedBand({ email }: { email?: string | null }) {
  const { t: tr } = useT();
  return (
    <section className="container-page pb-16 sm:pb-24">
      <Reveal className="relative isolate overflow-hidden rounded-[2rem] bg-brand-800 px-6 py-12 text-white sm:rounded-[2.5rem] sm:px-12 sm:py-16">
        <Aurora tone="brand" />
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <SectionLabel light>{tr('Get involved')}</SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{tr('There is a place for you to serve.')}</h2>
            <p className="mt-4 text-lg leading-relaxed text-white/75">{tr('Tell us a little about yourself and we will help you find the right ministry and connect you with its leaders.')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {email && (
              <a href={`mailto:${email}`} className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 font-display text-sm font-semibold transition hover:border-white hover:bg-white/10">
                <MailIcon className="h-4 w-4" /> {tr('Email the team')}
              </a>
            )}
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400">
              {tr('Contact us')} <ArrowIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function MinistriesPage() {
  const { t: tr } = useT();
  const [page, setPage] = usePageParam();
  const { data, error, loading, reload } = useApi<Page<MinistrySummary>>(`/public/ministries${qs({ page })}`);
  return (
    <>
      <Seo title={tr('Ministries')} description={tr('Ways our church serves, teaches and reaches out.')} />
      <PageHero
        crumbs={[{ to: '/', label: tr('Home') }, { label: tr('Ministries') }]}
        title={tr('Our ministries')}
        subtitle={tr('How our church serves, teaches and reaches out. Find a place to belong and to serve.')}
      />
      <div className="container-page section">
        {data && data.total > 0 && (
          <Reveal className="mb-12 flex flex-col gap-4 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <SectionLabel>{tr('Find your place')}</SectionLabel>
              <p className="mt-4 max-w-2xl font-display text-2xl leading-snug font-medium tracking-tight text-ink-950 sm:text-3xl">
                {tr('Every ministry is a family within the family. Pick one to see what it does, who leads it and when it meets.')}
              </p>
            </div>
            <p className="shrink-0 font-display text-sm text-slate-500">
              <span className="text-4xl font-semibold tracking-tight text-ink-950">{data.total}</span> {tr('ministries')}
            </p>
          </Reveal>
        )}
        {loading && <MinistriesSkeleton />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data?.items.length === 0 && <Empty>{tr('Ministries will be listed here soon.')}</Empty>}
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
          {data?.items.map((m, i) => (
            <Reveal key={m.id} delay={(i % 3) * 80} className="h-full">
              <MinistryTile m={m} index={(data.page - 1) * data.pageSize + i} />
            </Reveal>
          ))}
        </div>
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} label={tr('ministries')} />}
      </div>
      <InvolvedBand />
    </>
  );
}

/* ── Detail ───────────────────────────────────────────────────────────────────────────────── */

interface MinistryDetail {
  ministry: MinistrySummary & {
    description?: string | null; purpose?: string | null; history?: string | null;
    focusAreas?: { title: string; text?: string }[] | null; meets?: string | null; contactEmail?: string | null;
    seoTitle?: string | null; seoDescription?: string | null; branches: { id: string; name: string; slug: string }[];
  };
  leaders: StaffSummary[];
  events: EventSummary[];
  news: NewsSummary[];
  sermons: SermonSummary[];
  others?: MinistrySummary[];
  prev?: MinistrySummary | null;
  next?: MinistrySummary | null;
}

const LEAD = '[&_p:first-child]:font-display [&_p:first-child]:text-2xl [&_p:first-child]:leading-snug [&_p:first-child]:font-medium [&_p:first-child]:tracking-tight [&_p:first-child]:text-ink-950 sm:[&_p:first-child]:text-[1.75rem]';

function FocusAreas({ items }: { items: { title: string; text?: string }[] }) {
  const { t: tr } = useT();
  return (
    <section>
      <SectionLabel>{tr('Core focus areas')}</SectionLabel>
      <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">{tr('What we give ourselves to')}</h2>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2">
        {items.map((f, i) => (
          <Reveal as="li" key={i} delay={(i % 2) * 80} className="group relative overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white p-6 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-xl hover:shadow-slate-200/70 sm:p-7">
            <span className="absolute -top-3 -right-1 font-display text-7xl font-bold text-slate-100 transition group-hover:text-brand-50" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
            <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 font-display text-sm font-semibold text-gold-400">{i + 1}</span>
            <h3 className="relative mt-5 font-display text-xl font-semibold tracking-tight text-ink-950">{f.title}</h3>
            {f.text && <p className="relative mt-2 leading-relaxed text-slate-600">{f.text}</p>}
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function Story({ history, purpose }: { history?: string | null; purpose?: string | null }) {
  const { t: tr } = useT();
  return (
    <section className={`grid gap-4 ${history && purpose ? 'lg:grid-cols-2' : ''}`}>
      {history && (
        <Reveal className="rounded-[1.75rem] bg-slate-50 p-7 ring-1 ring-slate-200/70 sm:p-9">
          <SectionLabel>{tr('How it started')}</SectionLabel>
          <Prose text={history} className="mt-5 text-[1.05rem] [&_p]:text-slate-700" />
        </Reveal>
      )}
      {purpose && (
        <Reveal delay={80} className="relative isolate overflow-hidden rounded-[1.75rem] bg-ink-950 p-7 text-white sm:p-9">
          <Aurora />
          <SectionLabel light>{tr('Our purpose')}</SectionLabel>
          <svg viewBox="0 0 32 32" className="mt-5 h-9 w-9 text-gold-400" fill="currentColor" aria-hidden><path d={QUOTE} /></svg>
          <Prose text={purpose} className="mt-3 text-[1.05rem] [&_p]:text-white/80 [&_p:first-child]:font-display [&_p:first-child]:text-xl [&_p:first-child]:leading-snug [&_p:first-child]:text-white" />
        </Reveal>
      )}
    </section>
  );
}

function Sidebar({ data }: { data: MinistryDetail }) {
  const { t: tr } = useT();
  const m = data.ministry;
  const others = data.others ?? [];
  const facts = [
    m.meets && { icon: <ClockIcon className="h-4 w-4" />, label: tr('We meet'), value: m.meets },
    m.contactEmail && { icon: <MailIcon className="h-4 w-4" />, label: tr('Email'), value: <a href={`mailto:${m.contactEmail}`} className="break-all hover:text-brand-700">{m.contactEmail}</a> },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: React.ReactNode }[];
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      {(facts.length > 0 || data.leaders.length > 0) && (
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6">
          <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('At a glance')}</p>
          <dl className="mt-4 divide-y divide-slate-100">
            {facts.map((f) => (
              <div key={f.label} className="flex gap-3 py-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-950 text-gold-400">{f.icon}</span>
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">{f.label}</dt>
                  <dd className="font-medium text-ink-950">{f.value}</dd>
                </div>
              </div>
            ))}
            {data.leaders.length > 0 && (
              <div className="flex items-center gap-3 py-3">
                <div className="flex -space-x-2">
                  {data.leaders.slice(0, 3).map((l) => (
                    l.photoUrl
                      ? <Img key={l.id} src={l.photoUrl} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-white" />
                      : <span key={l.id} className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800 ring-2 ring-white">{l.name.charAt(0)}</span>
                  ))}
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-slate-500">{tr('Led by')}</dt>
                  <dd className="truncate font-medium text-ink-950">{data.leaders.map((l) => l.name).join(', ')}</dd>
                </div>
              </div>
            )}
          </dl>
        </div>
      )}
      {others.length > 1 && (
        <nav aria-label={tr('All ministries')} className="rounded-[1.75rem] bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <p className="px-3 pt-3 pb-2 font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('All ministries')}</p>
          <ul>
            {others.map((o) => {
              const active = o.id === m.id;
              return (
                <li key={o.id}>
                  <Link
                    to={`/ministries/${o.slug}`}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] transition ${active ? 'bg-ink-950 font-medium text-white' : 'text-slate-700 hover:bg-white hover:text-ink-950'}`}
                  >
                    <span className="min-w-0 truncate">{o.name}</span>
                    <ArrowIcon className={`h-4 w-4 shrink-0 transition ${active ? 'text-gold-400' : 'text-slate-300 group-hover:translate-x-0.5 group-hover:text-brand-700'}`} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </aside>
  );
}

function PrevNext({ prev, next }: { prev?: MinistrySummary | null; next?: MinistrySummary | null }) {
  const { t: tr } = useT();
  if (!prev && !next) return null;
  const card = (x: MinistrySummary, dir: 'prev' | 'next') => (
    <Link to={`/ministries/${x.slug}`} className={`group flex items-center gap-4 rounded-[1.5rem] border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/70 ${dir === 'next' ? 'flex-row-reverse text-right sm:col-start-2' : ''}`}>
      <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:w-28">
        {x.imageUrl ? <Img src={x.imageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder letter={x.name} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.15em] text-slate-500 uppercase ${dir === 'next' ? 'justify-end' : ''}`}>
          {dir === 'prev' && <ArrowIcon className="h-3.5 w-3.5 rotate-180 transition group-hover:-translate-x-0.5" />}
          {dir === 'prev' ? tr('Previous') : tr('Next')}
          {dir === 'next' && <ArrowIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />}
        </p>
        <p className="mt-1 truncate font-display text-lg font-semibold tracking-tight text-ink-950 group-hover:text-brand-700">{x.name}</p>
      </div>
    </Link>
  );
  return (
    <nav aria-label={tr('More ministries')} className="grid gap-4 sm:grid-cols-2">
      {prev && card(prev, 'prev')}
      {next && card(next, 'next')}
    </nav>
  );
}

export function MinistryPage() {
  const { t: tr } = useT();
  const { slug } = useParams();
  const { data, error, loading, reload } = useApi<MinistryDetail>(`/public/ministries/${slug}`);
  useSeen('Ministry', data?.ministry.id);
  if (loading) return <div className="container-page"><BrandLoader /></div>;
  if (error || !data) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  const { ministry: m } = data;
  const focus = (m.focusAreas ?? []).filter((f) => f?.title);
  return (
    <>
      <Seo title={m.seoTitle ?? m.name} description={m.seoDescription ?? m.summary} image={m.imageUrl} />
      <PageHero
        overlap
        crumbs={[{ to: '/', label: tr('Home') }, { to: '/ministries', label: tr('Ministries') }, { label: m.name }]}
        title={m.name}
        subtitle={m.summary}
      >
        {m.meets && (
          <p className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-sm text-white/85 backdrop-blur-md">
            <ClockIcon className="h-4 w-4 text-gold-400" /> {m.meets}
          </p>
        )}
      </PageHero>

      {/* Large feature photo overlapping the hero, as on the head office pages. */}
      <div className="container-page -mt-24 sm:-mt-28">
        <Reveal className={`is-in relative isolate overflow-hidden rounded-[2rem] bg-slate-200 shadow-2xl shadow-ink-950/20 sm:rounded-[2.5rem] ${m.imageUrl ? 'aspect-[16/9] sm:aspect-[21/9]' : 'aspect-[16/7] sm:aspect-[32/9]'}`}>
          {m.imageUrl ? <Img src={m.imageUrl} alt={m.imageAlt} eager className="absolute inset-0 h-full w-full object-cover" /> : <Placeholder letter={m.name} big />}
        </Reveal>
      </div>

      <div className="container-page section grid gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="min-w-0 space-y-16 sm:space-y-20 lg:col-span-8">
          {m.description ? (
            <Reveal>
              <SectionLabel>{tr('About this ministry')}</SectionLabel>
              <Prose text={m.description} className={`mt-6 text-lg [&_p]:text-slate-700 ${LEAD}`} />
            </Reveal>
          ) : (
            !focus.length && !m.history && !m.purpose && <Empty>{tr('More about this ministry is coming soon.')}</Empty>
          )}
          {focus.length > 0 && <FocusAreas items={focus} />}
          {(m.history || m.purpose) && <Story history={m.history} purpose={m.purpose} />}

          {data.leaders.length > 0 && (
            <section>
              <SectionHead eyebrow={tr('Leadership')} title={tr('Who leads')} size="md" />
              <div className="grid gap-4 xl:grid-cols-2">{data.leaders.map((s) => <StaffRow key={s.id} s={s} />)}</div>
            </section>
          )}
          {data.events.length > 0 && (
            <section>
              <SectionHead eyebrow={tr('Events')} title={tr('Coming up')} to="/events" linkLabel={tr('All events')} size="md" />
              <div className="grid gap-4 xl:grid-cols-2">{data.events.map((e) => <EventCard key={e.id} e={e} />)}</div>
            </section>
          )}
          {data.sermons.length > 0 && (
            <section>
              <SectionHead eyebrow={tr('Sermons')} title={tr('Recent messages')} to="/sermons" linkLabel={tr('All sermons')} size="md" />
              <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 2xl:grid-cols-3">{data.sermons.map((s) => <SermonCard key={s.id} s={s} />)}</div>
            </section>
          )}
          {data.news.length > 0 && (
            <section>
              <SectionHead eyebrow={tr('News')} title={tr('Stories')} to="/news" linkLabel={tr('All news')} size="md" />
              <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 2xl:grid-cols-3">{data.news.map((n) => <NewsCard key={n.id} n={n} />)}</div>
            </section>
          )}
          <PrevNext prev={data.prev} next={data.next} />
        </div>
        <div className="lg:col-span-4">
          <Sidebar data={data} />
        </div>
      </div>
      <InvolvedBand email={m.contactEmail} />
    </>
  );
}
