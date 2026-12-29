import { BannerSkeleton, PeopleSkeleton } from '../../components/skeletons';
import { Link } from 'react-router';
import { PersonCard, StaffSummary } from '../../components/cards';
import { ArrowIcon, Aurora, MailIcon, PageHero, PhoneIcon, Placeholder, QUOTE, Reveal, SectionLabel } from '../../components/modern';
import { Seo } from '../../components/Seo';
import { Empty, ErrorState, Img, Pagination, Prose, usePageParam } from '../../components/ui';
import { Page, qs, useApi } from '../../lib/api';
import { useSite } from '../../lib/site';
import { useT } from '../../lib/i18n';

/** The first person in the sort order (usually the senior pastor), shown large. */
function LeadPerson({ s, message }: { s: StaffSummary; message?: string | null }) {
  const { t: tr } = useT();
  return (
    <Reveal className="grid items-center gap-8 rounded-[2rem] border border-slate-200 bg-white p-4 sm:p-5 lg:grid-cols-12 lg:gap-12">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] lg:col-span-5 lg:aspect-[5/4]">
        {s.photoUrl ? (
          <Img src={s.photoUrl} alt={s.photoAlt ?? s.name} className="absolute inset-0 h-full w-full object-cover" eager />
        ) : (
          <>
            <Placeholder letter={s.name} big person />
          </>
        )}
      </div>
      <div className="px-3 pb-4 lg:col-span-7 lg:px-0 lg:pr-8">
        <SectionLabel>{s.position}</SectionLabel>
        <h2 className="mt-5 font-display text-4xl font-semibold tracking-[-0.03em] text-ink-950 sm:text-5xl">{s.name}</h2>
        {s.bio && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">{s.bio}</p>}
        {message && (
          <figure className="mt-8 max-w-2xl border-l-2 border-gold-400 pl-6">
            <svg viewBox="0 0 32 32" className="h-7 w-7 text-gold-400" fill="currentColor" aria-hidden><path d={QUOTE} /></svg>
            <blockquote className="mt-2 line-clamp-4 font-display text-xl leading-snug font-medium tracking-tight text-ink-950">{message}</blockquote>
            <Link to="/about#pastor" className="group mt-4 inline-flex items-center gap-2 font-display text-sm font-semibold text-brand-700">
              {tr('Read the full welcome')} <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
          </figure>
        )}
        {(s.email || s.phone) && (
          <div className="mt-8 flex flex-wrap gap-3">
            {s.email && <a href={`mailto:${s.email}`} className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-5 py-3 font-display text-sm font-semibold text-white transition hover:bg-brand-700"><MailIcon className="h-4 w-4" /> {tr('Email')}</a>}
            {s.phone && <a href={`tel:${s.phone}`} className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-5 py-3 font-display text-sm font-semibold text-ink-950 transition hover:border-ink-950"><PhoneIcon className="h-4 w-4" /> {tr('Call')}</a>}
          </div>
        )}
      </div>
    </Reveal>
  );
}

export default function Leadership() {
  const { t: tr } = useT();
  const [page, setPage] = usePageParam();
  const { data, error, loading, reload } = useApi<Page<StaffSummary>>(`/public/staff${qs({ page })}`);
  const { settings } = useSite();
  const structure = settings?.organization.leadershipStructure;
  const home = settings?.homepage;
  const [lead, ...rest] = data?.items ?? [];
  const featureFirst = !!lead && page === 1;
  // Show the pastor's welcome beside the lead person when it is theirs.
  const message = lead && home?.presidentMessage && (!home.presidentName || home.presidentName === lead.name)
    ? home.presidentMessage.split(/\n\s*\n/)[0]
    : null;

  return (
    <>
      <Seo title={tr('Leadership')} description={tr('Meet the pastors, elders and staff who serve our church.')} />
      <PageHero
        crumbs={[{ to: '/', label: tr('Home') }, { to: '/about', label: tr('About') }, { label: tr('Leadership') }]}
        title={tr('Our leadership')}
        subtitle={tr('The pastors, elders and staff who serve and care for our church family.')}
      >
        {data && data.total > 0 && (
          <p className="mt-8 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.07] py-1.5 pr-4 pl-1.5 text-sm text-white/80 backdrop-blur-md">
            <span className="flex -space-x-2" aria-hidden>
              {data.items.slice(0, 4).map((s, i) => (
                s.photoUrl
                  ? <Img key={s.id} src={s.photoUrl} alt="" className="h-7 w-7 rounded-full object-cover ring-2 ring-ink-950" />
                  : <span key={s.id} className={`flex h-7 w-7 items-center justify-center rounded-full text-[0.65rem] font-semibold text-white ring-2 ring-ink-950 ${['bg-brand-700', 'bg-ink-700', 'bg-brand-900', 'bg-ink-800'][i % 4]}`}>{s.name.charAt(0)}</span>
              ))}
            </span>
            {tr(data.total === 1 ? '{n} person serving' : '{n} people serving', { n: data.total })}
          </p>
        )}
        {loading && <BannerSkeleton widths={['w-48']} className="mt-8 h-[2.625rem]" />}
      </PageHero>

      <div className="container-page section space-y-16 sm:space-y-20">
        {loading && <PeopleSkeleton lead={page === 1} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && data.items.length === 0 && <Empty>{tr('Leadership profiles will appear here soon.')}</Empty>}
        {featureFirst && <LeadPerson s={lead} message={message} />}
        {data && (featureFirst ? rest : data.items).length > 0 && (
          <section>
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <SectionLabel>{tr('Pastors and staff')}</SectionLabel>
                <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">{tr('Serving alongside')}</h2>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {(featureFirst ? rest : data.items).map((s, i) => (
                <Reveal key={s.id} delay={(i % 4) * 70} className="h-full"><PersonCard s={s} index={i + 1} /></Reveal>
              ))}
            </div>
          </section>
        )}
        {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} label={tr('people')} />}

        {structure && (
          <Reveal as="section" className="grid gap-10 rounded-[2rem] bg-slate-50 p-8 ring-1 ring-slate-200/70 sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionLabel>{tr('How we are led')}</SectionLabel>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">{tr('Leadership and structure')}</h2>
            </div>
            <Prose text={structure} className="text-lg lg:col-span-8 [&_p]:text-slate-700" />
          </Reveal>
        )}
      </div>

      <section className="container-page pb-16 sm:pb-24">
        <Reveal className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 px-6 py-12 text-white sm:rounded-[2.5rem] sm:px-12 sm:py-16">
          <Aurora />
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <SectionLabel light>{tr('We are here for you')}</SectionLabel>
              <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{tr('Need to talk to a pastor?')}</h2>
              <p className="mt-4 text-lg leading-relaxed text-white/70">{tr('For prayer, counselling, a visit or a question about faith, reach out. Our pastors would love to hear from you.')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/prayer" className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 font-display text-sm font-semibold transition hover:border-white hover:bg-white/10">{tr('Send a prayer request')}</Link>
              <Link to="/contact" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400">{tr('Contact us')} <ArrowIcon className="h-4 w-4" /></Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
