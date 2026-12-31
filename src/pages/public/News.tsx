import { useSeen } from '../../lib/reach';
import { BannerSkeleton, NewsSkeleton } from '../../components/skeletons';
import { BrandLoader } from '../../components/BrandLoader';
import { Link, useParams, useSearchParams } from 'react-router';
import { NewsCard, NewsSummary, viewsText } from '../../components/cards';
import { ArrowIcon, Aurora, ClockIcon, FilterPills, PageHero, Placeholder, Reveal, SectionLabel, ShareButtons } from '../../components/modern';
import { Seo } from '../../components/Seo';
import { Empty, ErrorState, Img, Pagination, Prose } from '../../components/ui';
import { Page, qs, useApi } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { useT } from '../../lib/i18n';

type Ref = { name: string; slug: string };

export function NewsPage() {
  const { t: tr } = useT();
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data, error, loading, reload } = useApi<Page<NewsSummary> & { categories: Ref[] }>(`/public/news${qs({ category, page })}`);
  const [lead, ...rest] = data?.items ?? [];
  const featureFirst = !!lead && page === 1;
  return (
    <>
      <Seo title={tr('News')} description={tr('Announcements, outreach stories, reports and testimonies.')} />
      <PageHero crumbs={[{ to: '/', label: tr('Home') }, { label: tr('News') }]} title={tr('News and stories')} subtitle={tr('Announcements, outreach stories, humanitarian reports and testimonies from our church family.')}>
        {data && data.categories.length > 0 && (
          <div className="mt-10">
            <FilterPills light label={tr('Categories')} value={category} onChange={(v) => setParams(v ? { category: v } : {})}
              options={[{ value: '', label: tr('All') }, ...data.categories.map((c) => ({ value: c.slug, label: c.name }))]} />
          </div>
        )}
        {loading && <BannerSkeleton widths={['w-14', 'w-36', 'w-36', 'w-28']} className="mt-10 h-10" />}
      </PageHero>
      <div className="container-page section">
        {loading && <NewsSkeleton lead={page === 1} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data?.items.length === 0 && <Empty>{tr('No articles yet.')}</Empty>}
        {data && data.items.length > 0 && (
          <>
            {featureFirst && (
              <Reveal className="mb-16 sm:mb-20">
                <Link to={`/news/${lead.slug}`} className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[2rem] lg:col-span-7">
                    {lead.imageUrl ? (
                      <Img src={lead.imageUrl} alt={lead.imageAlt} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    ) : (
                      <Placeholder letter={lead.title} big />
                    )}
                    <span className="absolute top-5 left-5 rounded-full bg-gold-400 px-3 py-1 font-display text-[0.6875rem] font-bold tracking-[0.14em] text-ink-950 uppercase">{tr('Latest')}</span>
                  </div>
                  <div className="lg:col-span-5">
                    <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">{[lead.category?.name ?? tr('News'), formatDate(lead.publishAt ?? lead.createdAt), viewsText(lead.views)].filter(Boolean).join(' · ')}</p>
                    <h2 className="mt-4 font-display text-3xl leading-tight font-semibold tracking-[-0.02em] text-ink-950 transition-colors group-hover:text-brand-700 sm:text-4xl lg:text-5xl">{lead.title}</h2>
                    {lead.excerpt && <p className="mt-5 line-clamp-4 text-lg leading-relaxed text-slate-600">{lead.excerpt}</p>}
                    <span className="mt-8 inline-flex items-center gap-3 font-display text-sm font-semibold text-ink-950">
                      {tr('Read the story')}
                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white"><ArrowIcon /></span>
                    </span>
                  </div>
                </Link>
              </Reveal>
            )}
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {(featureFirst ? rest : data.items).map((n, i) => (
                <Reveal key={n.id} delay={(i % 3) * 80}><NewsCard n={n} /></Reveal>
              ))}
            </div>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => setParams({ ...(category ? { category } : {}), page: String(p) })} label={tr('articles')} />
          </>
        )}
      </div>
      <StoryBand />
    </>
  );
}

/** Closing band shared by the news pages. */
function StoryBand() {
  const { t: tr } = useT();
  return (
    <section className="container-page pb-16 sm:pb-24">
      <Reveal className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 px-6 py-12 text-white sm:rounded-[2.5rem] sm:px-12 sm:py-16">
        <Aurora />
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <SectionLabel light>{tr('Share your story')}</SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{tr('Has God been at work in your life?')}</h2>
            <p className="mt-4 text-lg leading-relaxed text-white/70">{tr('We love to hear testimonies and news from our church family. Send us yours and it may encourage someone else.')}</p>
          </div>
          <Link to="/contact" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-white px-6 py-3.5 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400 lg:self-auto">
            {tr('Send us your story')} <ArrowIcon className="h-4 w-4" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

interface NewsDetail extends NewsSummary {
  body: string; seoTitle?: string | null; seoDescription?: string | null; ministry?: Ref | null;
  recent?: NewsSummary[]; categories?: (Ref & { count: number })[]; newer?: NewsSummary | null; older?: NewsSummary | null;
}

const readMinutes = (text: string) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 200));

function NewsSidebar({ n }: { n: NewsDetail }) {
  const { t: tr } = useT();
  const date = n.publishAt ?? n.createdAt;
  const facts = [
    { label: tr('Published'), value: <time dateTime={date}>{formatDate(date)}</time> },
    n.category && { label: tr('Category'), value: <Link to={`/news?category=${n.category.slug}`} className="hover:text-brand-700">{n.category.name}</Link> },
    n.ministry && { label: tr('Ministry'), value: <Link to={`/ministries/${n.ministry.slug}`} className="hover:text-brand-700">{n.ministry.name}</Link> },
    { label: tr('Reading time'), value: tr('{n} min read', { n: readMinutes(n.body ?? '') }) },
  ].filter(Boolean) as { label: string; value: React.ReactNode }[];
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6">
        <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('About this story')}</p>
        <dl className="mt-3 divide-y divide-slate-100">
          {facts.map((f) => (
            <div key={f.label} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-sm text-slate-500">{f.label}</dt>
              <dd className="text-right font-medium text-ink-950">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 hidden border-t border-slate-100 pt-4 lg:block"><ShareButtons title={n.title} /></div>
      </div>
      {(n.recent?.length ?? 0) > 0 && (
        <nav aria-label={tr('Latest stories')} className="rounded-[1.75rem] bg-slate-50 p-3 ring-1 ring-slate-200/70">
          <p className="px-3 pt-3 pb-2 font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('Latest stories')}</p>
          <ul>
            {n.recent!.map((r) => (
              <li key={r.id}>
                <Link to={`/news/${r.slug}`} className="group flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-white">
                  <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg">
                    {r.imageUrl ? <Img src={r.imageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder letter={r.title} />}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-[0.95rem] leading-snug font-medium text-ink-950 group-hover:text-brand-700">{r.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{formatDate(r.publishAt ?? r.createdAt)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {(n.categories?.length ?? 0) > 0 && (
        <nav aria-label={tr('Categories')} className="rounded-[1.75rem] border border-slate-200 bg-white p-6">
          <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('Categories')}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {n.categories!.map((c) => {
              const active = c.slug === n.category?.slug;
              return (
                <li key={c.slug}>
                  <Link to={`/news?category=${c.slug}`} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm transition ${active ? 'bg-ink-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                    {c.name}<span className={`text-xs ${active ? 'text-gold-400' : 'text-slate-400'}`}>{c.count}</span>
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

function NewerOlder({ newer, older }: { newer?: NewsSummary | null; older?: NewsSummary | null }) {
  const { t: tr } = useT();
  if (!newer && !older) return null;
  const card = (x: NewsSummary, dir: 'newer' | 'older') => (
    <Link to={`/news/${x.slug}`} className={`group flex items-center gap-4 rounded-[1.5rem] border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/70 ${dir === 'older' ? 'flex-row-reverse text-right sm:col-start-2' : ''}`}>
      <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:w-28">
        {x.imageUrl ? <Img src={x.imageUrl} alt="" className="h-full w-full object-cover" /> : <Placeholder letter={x.title} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.15em] text-slate-500 uppercase ${dir === 'older' ? 'justify-end' : ''}`}>
          {dir === 'newer' && <ArrowIcon className="h-3.5 w-3.5 rotate-180 transition group-hover:-translate-x-0.5" />}
          {dir === 'newer' ? tr('Newer') : tr('Older')}
          {dir === 'older' && <ArrowIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />}
        </p>
        <p className="mt-1 line-clamp-2 font-display text-base leading-snug font-semibold tracking-tight text-ink-950 group-hover:text-brand-700 sm:text-lg">{x.title}</p>
      </div>
    </Link>
  );
  return (
    <nav aria-label={tr('More stories')} className="grid gap-4 sm:grid-cols-2">
      {newer && card(newer, 'newer')}
      {older && card(older, 'older')}
    </nav>
  );
}

export function NewsPostPage() {
  const { t: tr } = useT();
  const { slug } = useParams();
  const { data: n, error, loading, reload } = useApi<NewsDetail>(`/public/news/${slug}`);
  useSeen('NewsPost', n?.id);
  if (loading) return <div className="container-page"><BrandLoader /></div>;
  if (error || !n) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  const date = n.publishAt ?? n.createdAt;
  // Show the excerpt as an intro only when the body does not already repeat it.
  const squash = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const lead = n.excerpt && !squash(n.body ?? '').includes(squash(n.excerpt)) ? n.excerpt : null;
  const crumbs = [{ to: '/', label: tr('Home') }, { to: '/news', label: tr('News') }, ...(n.category ? [{ to: `/news?category=${n.category.slug}`, label: n.category.name }] : [])];
  return (
    <>
      <Seo title={n.seoTitle ?? n.title} description={n.seoDescription ?? n.excerpt} image={n.imageUrl} />
      <PageHero crumbs={crumbs} title={n.title} size="sm" overlap={!!n.imageUrl}>
        <p className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/70">
          {n.category && (
            <Link to={`/news?category=${n.category.slug}`} className="rounded-full bg-gold-400 px-3 py-1 font-display text-xs font-bold text-ink-950">{n.category.name}</Link>
          )}
          <time dateTime={date}>{formatDate(date)}</time>
          {!!n.views && <span>{viewsText(n.views)}</span>}
          <span className="inline-flex items-center gap-1.5"><ClockIcon className="h-4 w-4 text-gold-400" />{tr('{n} min read', { n: readMinutes(n.body ?? '') })}</span>
          {n.ministry && <Link to={`/ministries/${n.ministry.slug}`} className="hover:text-white">{n.ministry.name}</Link>}
        </p>
      </PageHero>

      {n.imageUrl && (
        <div className="container-page -mt-24 sm:-mt-28">
          <Reveal className="is-in relative isolate aspect-[16/9] overflow-hidden rounded-[2rem] bg-slate-200 shadow-2xl shadow-ink-950/20 sm:aspect-[21/9] sm:rounded-[2.5rem]">
            <Img src={n.imageUrl} alt={n.imageAlt} eager className="absolute inset-0 h-full w-full object-cover" />
          </Reveal>
        </div>
      )}

      <div className="container-page section grid gap-12 lg:grid-cols-12 lg:gap-14">
        <article className="min-w-0 lg:col-span-8">
          <div className="max-w-3xl 2xl:max-w-[56rem]">
            {lead && <p className="mb-10 font-display text-2xl leading-snug font-medium tracking-tight text-ink-950 sm:text-[1.75rem] 2xl:text-[2rem]">{lead}</p>}
            <Prose text={n.body} className="text-lg leading-relaxed 2xl:text-[1.2rem] [&_p]:text-slate-700" />
            <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-display text-sm font-semibold text-ink-950">{tr('Share this story')}</p>
              <ShareButtons title={n.title} />
            </div>
          </div>
          <div className="mt-14"><NewerOlder newer={n.newer} older={n.older} /></div>
        </article>
        <div className="lg:col-span-4">
          <NewsSidebar n={n} />
        </div>
      </div>
      <StoryBand />
    </>
  );
}
