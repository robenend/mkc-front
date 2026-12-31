import { SermonsSkeleton } from '../../components/skeletons';
import { BrandLoader } from '../../components/BrandLoader';
import { FormEvent, ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { SermonCard, SermonSummary, sermonThumb, speakerLine, viewsText } from '../../components/cards';
import { ArrowIcon, NeighbourLinks, PageHero, Placeholder, PlayIcon, Reveal, SectionHead, ShareButtons } from '../../components/modern';
import { Select } from '../../components/Select';
import { Seo } from '../../components/Seo';
import { seen, useSeen } from '../../lib/reach';
import { VideoPlayer } from '../../components/VideoPlayer';
import { Empty, ErrorState, Img, Pagination, Prose } from '../../components/ui';
import { Page, qs, useApi } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { safeHref } from '../../lib/safeUrl';
import { linkHost, parseVideo } from '../../lib/video';
import { useT } from '../../lib/i18n';

type Ref = { name: string; slug: string };

/* ── Listing ──────────────────────────────────────────────────────────────────────────────── */

/** The newest message, shown large at the top of the first page. */
function LatestSermon({ s }: { s: SermonSummary }) {
  const { t: tr } = useT();
  const thumb = sermonThumb(s);
  return (
    <Reveal className="mb-16 sm:mb-20">
      <Link to={`/sermons/${s.slug}`} className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="relative aspect-video overflow-hidden rounded-[2rem] bg-ink-950 lg:col-span-7">
          {thumb ? (
            <Img src={thumb} alt={s.imageUrl ? s.imageAlt : ''} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          ) : (
            <Placeholder letter={s.title} big />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-transparent" aria-hidden />
          <span className="absolute top-5 left-5 rounded-full bg-gold-400 px-3 py-1 font-display text-[0.6875rem] font-bold tracking-[0.14em] text-ink-950 uppercase">{tr('Latest message')}</span>
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-white text-brand-700 shadow-2xl transition duration-300 group-hover:scale-110">
              <span className="ping-soft absolute inset-0 rounded-full bg-white/60" />
              <PlayIcon className="relative ml-1 h-8 w-8" />
            </span>
          </span>
        </div>
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-brand-700 uppercase">{[s.category?.name ?? tr('Sermon'), formatDate(s.preachedOn), viewsText(s.views)].filter(Boolean).join(' · ')}</p>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold tracking-[-0.02em] text-ink-950 transition-colors group-hover:text-brand-700 sm:text-4xl lg:text-5xl">{s.title}</h2>
          <p className="mt-4 text-lg text-slate-600">
            {[speakerLine(s.speaker), s.scripture].filter(Boolean).join(' · ')}
          </p>
          {s.description && <p className="mt-4 line-clamp-3 leading-relaxed text-slate-600">{s.description}</p>}
          <span className="mt-8 inline-flex items-center gap-3 font-display text-sm font-semibold text-ink-950">
            {s.videoUrl ? tr('Watch now') : tr('Listen now')}
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white"><ArrowIcon /></span>
          </span>
        </div>
      </Link>
    </Reveal>
  );
}

export function SermonsPage() {
  const { t: tr } = useT();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const speaker = params.get('speaker') ?? '';
  const category = params.get('category') ?? '';
  const page = Number(params.get('page') ?? 1);
  const { data, error, loading, reload } = useApi<Page<SermonSummary>>(`/public/sermons${qs({ q, speaker, category, page })}`);
  const { data: filters } = useApi<{ speakers: Ref[]; categories: Ref[] }>('/public/sermon-filters');
  const filtered = !!(q || speaker || category);
  const [lead, ...rest] = data?.items ?? [];
  const featureFirst = !!lead && page === 1 && !filtered;

  const update = (next: Record<string, string>) => {
    const merged = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) v ? merged.set(k, v) : merged.delete(k);
    if (!('page' in next)) merged.delete('page');
    setParams(merged);
  };

  const onSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    update({ q: String(new FormData(e.currentTarget).get('q') ?? '') });
  };

  return (
    <>
      <Seo title={tr('Sermons')} description={tr('Listen to and watch recent sermons.')} />
      <PageHero overlap crumbs={[{ to: '/', label: tr('Home') }, { label: tr('Sermons') }]} title={tr('Listen and watch')} subtitle={tr('Study God\'s word with us. Messages from our pastors and invited preachers, ready to watch or listen to anytime.')} />

      <div className="container-page relative z-10 -mt-20 sm:-mt-24">
        <Reveal className="is-in">
          <form role="search" onSubmit={onSearch} className="grid gap-3 rounded-[2rem] bg-white p-3 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 sm:p-4 lg:grid-cols-[minmax(0,1fr)_13rem_13rem_auto]">
            <label htmlFor="sermon-q" className="sr-only">{tr('Search sermons')}</label>
            <input id="sermon-q" name="q" type="search" defaultValue={q} key={q} className="input-search rounded-2xl border-transparent bg-slate-50" placeholder={tr('Search by title, scripture or preacher')} />
            <Select id="sermon-speaker" aria-label={tr('Preacher')} value={speaker} onChange={(v) => update({ speaker: v })}
              options={[{ value: '', label: tr('All preachers') }, ...(filters?.speakers ?? []).map((s) => ({ value: s.slug, label: s.name }))]} />
            <Select id="sermon-category" aria-label={tr('Series')} value={category} onChange={(v) => update({ category: v })}
              options={[{ value: '', label: tr('All series') }, ...(filters?.categories ?? []).map((c) => ({ value: c.slug, label: c.name }))]} />
            <button className="rounded-2xl bg-ink-950 px-7 py-3 font-display text-sm font-semibold text-white transition hover:bg-brand-700">{tr('Search')}</button>
          </form>
        </Reveal>
      </div>

      <div className="container-page pt-14 pb-16 sm:pt-16 sm:pb-24">
        {loading && <SermonsSkeleton lead={page === 1 && !filtered} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data && data.items.length === 0 && (
          <Empty>
            {filtered ? (
              <>{tr('No sermons match your search.')} <button className="link" onClick={() => setParams({})}>{tr('Clear filters')}</button></>
            ) : (
              tr('Sermons will appear here once they are published.')
            )}
          </Empty>
        )}
        {data && data.items.length > 0 && (
          <>
            <p className="sr-only" aria-live="polite">{tr('{n} sermons found', { n: data.total })}</p>
            {filtered && (
              <p className="mb-8 text-sm text-slate-500">
                {tr(data.total === 1 ? '{n} message found' : '{n} messages found', { n: data.total })} · <button className="link" onClick={() => setParams({})}>{tr('Clear filters')}</button>
              </p>
            )}
            {featureFirst && <LatestSermon s={lead} />}
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {(featureFirst ? rest : data.items).map((s, i) => (
                <Reveal key={s.id} delay={(i % 4) * 80}><SermonCard s={s} /></Reveal>
              ))}
            </div>
            <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={(p) => update({ page: String(p) })} label={tr('sermons')} />
          </>
        )}
      </div>
    </>
  );
}

/* ── Detail ───────────────────────────────────────────────────────────────────────────────── */

interface SermonDetail extends Omit<SermonSummary, 'speaker'> {
  speaker?: (NonNullable<SermonSummary['speaker']> & { bio?: string | null; photoUrl?: string | null }) | null;
  transcript?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  ministry?: Ref | null;
  newer?: SermonSummary | null;
  older?: SermonSummary | null;
  more?: SermonSummary[];
}

const card = 'rounded-[1.75rem] border border-slate-200 bg-white p-6';
const cardLabel = 'font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-ink-950">{children}</dd>
    </div>
  );
}

function SermonSidebar({ s }: { s: SermonDetail }) {
  const { t: tr } = useT();
  const video = parseVideo(s.videoUrl);
  const videoHref = safeHref(s.videoUrl);
  const sp = s.speaker;
  return (
    <aside className="space-y-4 lg:sticky lg:top-28">
      {sp && (
        <div className={card}>
          <p className={cardLabel}>{tr('Preacher')}</p>
          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
              {sp.photoUrl
                ? <Img src={sp.photoUrl} alt={sp.name} className="h-full w-full object-cover" />
                : <Placeholder letter={sp.name} person />}
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight font-semibold text-ink-950">{sp.name}</p>
              {sp.title && <p className="mt-0.5 text-sm text-slate-500">{sp.title}</p>}
              {sp.guest && <span className="mt-1.5 inline-block rounded-full bg-gold-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800">{tr('Guest')}{sp.affiliation ? ` · ${sp.affiliation}` : ''}</span>}
            </div>
          </div>
          {sp.bio && <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-slate-600">{sp.bio}</p>}
          <Link to={`/sermons?speaker=${sp.slug}`} className="group mt-4 inline-flex items-center gap-2 font-display text-sm font-semibold text-brand-700">
            {tr('More from {name}', { name: sp.name.split(' ')[0] })} <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      )}

      <div className={card}>
        <p className={cardLabel}>{tr('About this message')}</p>
        <dl className="mt-3 divide-y divide-slate-100">
          <Row label={tr('Preached on')}><time dateTime={s.preachedOn}>{formatDate(s.preachedOn)}</time></Row>
          {s.scripture && <Row label={tr('Scripture')}>{s.scripture}</Row>}
          {s.category && <Row label={tr('Series')}><Link to={`/sermons?category=${s.category.slug}`} className="hover:text-brand-700">{s.category.name}</Link></Row>}
          {s.ministry && <Row label={tr('Ministry')}><Link to={`/ministries/${s.ministry.slug}`} className="hover:text-brand-700">{s.ministry.name}</Link></Row>}
        </dl>
        <div className="mt-3 hidden border-t border-slate-100 pt-4 lg:block"><ShareButtons title={s.title} /></div>
      </div>

      {(s.audioUrl || videoHref) && (
        <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-ink-950 p-6 text-white">
          <div className="absolute -top-20 -right-20 -z-10 h-56 w-56 rounded-full bg-brand-700/40 blur-3xl" aria-hidden />
          {s.audioUrl && (
            <>
              <p className="font-display text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">{tr('Listen')}</p>
              <audio onPlay={() => seen('Sermon', s.id, 'play')} controls preload="none" className="mt-4 w-full" src={s.audioUrl} />
              <a href={safeHref(s.audioUrl)} className="mt-3 inline-block text-sm font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white" download>{tr('Download audio')}</a>
            </>
          )}
          {videoHref && (
            <a href={videoHref} target="_blank" rel="noreferrer" className={`flex items-center justify-between rounded-full bg-white py-2 pr-2 pl-5 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400 ${s.audioUrl ? 'mt-5' : ''}`}>
              {video && video.provider !== 'file' ? tr('Open on {site}', { site: video.label }) : video ? tr('Download the video') : tr('Watch on {site}', { site: linkHost(s.videoUrl) ?? tr('the web') })}
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-white"><ArrowIcon className="h-4 w-4 -rotate-45" /></span>
            </a>
          )}
        </div>
      )}
    </aside>
  );
}

const neighbour = (x?: SermonSummary | null) => (x ? { to: `/sermons/${x.slug}`, title: x.title, image: sermonThumb(x) } : null);

export function SermonPage() {
  const { t: tr } = useT();
  const { slug } = useParams();
  const { data: s, error, loading, reload } = useApi<SermonDetail>(`/public/sermons/${slug}`);
  useSeen('Sermon', s?.id);
  if (loading) return <div className="container-page"><BrandLoader /></div>;
  if (error || !s) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  const video = parseVideo(s.videoUrl);
  const hasMedia = !!video || !!s.imageUrl;
  const crumbs = [{ to: '/', label: tr('Home') }, { to: '/sermons', label: tr('Sermons') }, ...(s.category ? [{ to: `/sermons?category=${s.category.slug}`, label: s.category.name }] : [])];
  return (
    <>
      <Seo title={s.seoTitle ?? s.title} description={s.seoDescription ?? s.description ?? s.scripture} image={s.imageUrl ?? video?.thumb} />
      <PageHero crumbs={crumbs} title={s.title} size="sm" overlap={hasMedia}>
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/70">
          {s.speaker && <span className="font-medium text-white">{s.speaker.name}</span>}
          <time dateTime={s.preachedOn}>{formatDate(s.preachedOn)}</time>
          {!!s.views && <span>{viewsText(s.views)}</span>}
          {s.scripture && <span className="rounded-full bg-white/10 px-3 py-1 font-display text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur-md">{s.scripture}</span>}
          {s.speaker?.guest && <span className="rounded-full bg-gold-400 px-3 py-1 font-display text-xs font-bold text-ink-950">{tr('Guest preacher')}</span>}
        </div>
      </PageHero>

      <div className={`container-page relative z-10 grid gap-12 pb-16 sm:pb-24 lg:grid-cols-12 lg:gap-14 ${hasMedia ? '-mt-24 sm:-mt-28' : 'pt-16 sm:pt-24'}`}>
        <article className="min-w-0 lg:col-span-8">
          {hasMedia && (
            <Reveal className="is-in mb-12 overflow-hidden rounded-[2rem] shadow-2xl shadow-ink-950/30">
              {video ? (
                <VideoPlayer onPlay={() => seen('Sermon', s.id, 'play')} url={s.videoUrl} title={s.title} poster={s.imageUrl} />
              ) : (
                <Img src={s.imageUrl} alt={s.imageAlt} className="aspect-video w-full object-cover" eager />
              )}
            </Reveal>
          )}
          <div className="max-w-3xl 2xl:max-w-[56rem]">
            {s.description ? (
              <Prose text={s.description} className="text-lg leading-relaxed 2xl:text-[1.2rem] [&_p]:text-slate-700 [&_p:first-child]:font-display [&_p:first-child]:text-2xl [&_p:first-child]:leading-snug [&_p:first-child]:font-medium [&_p:first-child]:tracking-tight [&_p:first-child]:text-ink-950 sm:[&_p:first-child]:text-[1.75rem]" />
            ) : (
              <p className="font-display text-2xl leading-snug font-medium tracking-tight text-ink-950">
                {s.speaker && s.scripture ? tr('A message from {name} on {scripture}', { name: s.speaker.name, scripture: s.scripture }) : s.speaker ? tr('A message from {name}', { name: s.speaker.name }) : s.scripture ? tr('A message on {scripture}', { scripture: s.scripture }) : tr('A message from our church.')}
              </p>
            )}
            {s.transcript && (
              <details className="group mt-10 rounded-[1.75rem] bg-slate-50 p-6 ring-1 ring-slate-200/70 sm:p-8">
                <summary className="flex cursor-pointer list-none items-center justify-between font-display text-lg font-semibold text-ink-950">
                  {tr('Read the transcript')}
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white ring-1 ring-slate-200 transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <Prose text={s.transcript} className="mt-6 [&_p]:text-slate-700" />
              </details>
            )}
            <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-display text-sm font-semibold text-ink-950">{tr('Share this message')}</p>
              <ShareButtons title={s.title} />
            </div>
          </div>
          <div className="mt-14">
            <NeighbourLinks label={tr('More sermons')} prev={neighbour(s.newer)} next={neighbour(s.older)} prevLabel="Newer" nextLabel="Older" />
          </div>
        </article>
        <div className="lg:col-span-4">
          <SermonSidebar s={s} />
        </div>
      </div>

      {(s.more?.length ?? 0) > 0 && (
        <section className="container-page pb-16 sm:pb-24">
          <div className="border-t border-slate-200 pt-16 sm:pt-20">
            <SectionHead eyebrow={tr('Keep listening')} title={tr('More messages')} to="/sermons" linkLabel={tr('All sermons')} size="md" />
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {s.more!.map((m, i) => <Reveal key={m.id} delay={i * 80}><SermonCard s={m} /></Reveal>)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
