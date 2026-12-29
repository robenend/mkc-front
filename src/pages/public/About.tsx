import { BrandLoader } from '../../components/BrandLoader';
import { serviceTime } from '../../lib/format';
import { Link } from 'react-router';
import { StaffRow, StaffSummary } from '../../components/cards';
import { ArrowIcon, Aurora, ClockIcon, PageHero, PinIcon, QUOTE, Reveal, SectionLabel, Star } from '../../components/modern';
import { Seo } from '../../components/Seo';
import { ErrorState, Img, Prose, fill } from '../../components/ui';
import { Page, useApi } from '../../lib/api';
import { useSite } from '../../lib/site';
import { useT } from '../../lib/i18n';

const paragraphs = (text?: string | null) => (text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** Section heading used down the left side of the page. */
function Heading({ n, label, title, children }: { n: string; label: string; title: string; children?: React.ReactNode }) {
  return (
    <div>
      <SectionLabel n={n}>{label}</SectionLabel>
      <h2 className="mt-5 font-display text-4xl font-semibold tracking-[-0.03em] text-balance text-ink-950 sm:text-5xl">{title}</h2>
      {children}
    </div>
  );
}

export default function About() {
  const { t: tr } = useT();
  const { settings, loading, error, reload } = useSite();
  const { data: staff } = useApi<Page<StaffSummary>>('/public/staff?pageSize=4');
  if (error && !settings) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  if (loading || !settings) return <div className="container-page"><BrandLoader /></div>;
  const org = settings.organization;
  const home = settings.homepage;
  const stats = home.stats ?? [];
  const history = paragraphs(org.history);
  const leaders = staff?.items ?? [];

  // Number only the sections that have content, and list them as jump links in the hero.
  const present = [
    { id: 'who', label: tr('Who we are'), show: true },
    { id: 'vision', label: tr('Vision and mission'), show: !!(org.vision || org.mission) },
    { id: 'beliefs', label: tr('What we believe'), show: org.beliefs.length > 0 },
    { id: 'history', label: tr('Our history'), show: !!(org.origins || history.length) },
    { id: 'pastor', label: tr('Pastor’s welcome'), show: !!home.presidentMessage },
    { id: 'leadership', label: tr('Leadership'), show: !!(org.leadershipStructure || leaders.length) },
  ].filter((s) => s.show);
  const num = (id: string) => String(present.findIndex((s) => s.id === id) + 1).padStart(2, '0');

  return (
    <>
      <Seo title={tr('About')} description={org.tagline ?? org.mission} />
      <PageHero
        overlap={stats.length > 0}
        crumbs={[{ to: '/', label: tr('Home') }, { label: tr('About us') }]}
        title={org.name}
        subtitle={org.tagline}
      >
        {present.length > 1 && (
          <nav aria-label={tr('On this page')} className="mt-10 flex flex-wrap gap-2">
            {present.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 font-display text-xs font-medium text-white/85 backdrop-blur-md transition hover:border-white/40 hover:bg-white/15 hover:text-white">
                {s.label}
              </a>
            ))}
          </nav>
        )}
      </PageHero>

      {/* Counters overlapping the hero */}
      {stats.length > 0 && (
        <div className="container-page relative z-10 -mt-20 sm:-mt-24">
          <Reveal className={`is-in grid grid-cols-2 divide-slate-200 rounded-[2rem] bg-white p-2 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 lg:divide-x ${['', 'lg:grid-cols-1', 'lg:grid-cols-2', 'lg:grid-cols-3', 'lg:grid-cols-4'][stats.length] ?? 'lg:grid-cols-4'}`}>
            {stats.map((s, i) => (
              <div key={i} className="px-6 py-6 sm:px-8 sm:py-8">
                <p className="font-display text-4xl font-semibold tracking-tight text-ink-950 sm:text-5xl">{s.value}</p>
                <p className="mt-1 text-sm text-slate-500">{s.label}</p>
              </div>
            ))}
          </Reveal>
        </div>
      )}

      {/* Who we are */}
      <section id="who" className="section scroll-mt-28">
        <div className="container-page grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-6">
            <Heading n={num('who')} label={tr('Who we are')} title={tr('A family built on one foundation')} />
            {home.historySummary && <p className="mt-8 font-display text-xl leading-snug font-medium tracking-tight text-ink-950 sm:text-2xl">{home.historySummary}</p>}
            {org.denomination && <p className="mt-5 text-lg leading-relaxed text-slate-600">{org.denomination}</p>}
            {org.parentName && (
              <p className="mt-6 text-slate-600">
                {fill(tr('We are a local congregation of {church}.'), { church: org.parentUrl ? <a href={org.parentUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-700">{org.parentName}</a> : <strong>{org.parentName}</strong> })}
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/contact" className="inline-flex items-center gap-2 rounded-full bg-ink-950 px-6 py-3.5 font-display text-sm font-semibold text-white transition hover:bg-brand-700">{tr('Plan your visit')} <ArrowIcon className="h-4 w-4" /></Link>
              <Link to="/join" className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-6 py-3.5 font-display text-sm font-semibold text-ink-950 transition hover:border-ink-950">{tr('Become a member')}</Link>
              <Link to="/ministries" className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-6 py-3.5 font-display text-sm font-semibold text-ink-950 transition hover:border-ink-950">{tr('Our ministries')}</Link>
            </div>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-6">
            {home.aboutImageUrl ? (
              <Img src={home.aboutImageUrl} alt="" className="aspect-[4/3] w-full rounded-[2rem] object-cover" />
            ) : (
              <figure className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 p-8 text-white sm:p-12">
                <Aurora />
                <Star className="absolute top-8 right-8 h-7 w-7 text-gold-400/70" />
                <svg viewBox="0 0 32 32" className="h-12 w-12 text-gold-400" fill="currentColor" aria-hidden><path d={QUOTE} /></svg>
                <blockquote className="mt-6 font-display text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl">
                  {home.heroVerse ?? 'For no one can lay any other foundation than that which has been laid, which is Jesus Christ.'}
                </blockquote>
                <figcaption className="mt-6 text-sm font-semibold tracking-[0.16em] text-gold-400 uppercase">{home.heroVerseRef ?? '1 Corinthians 3:11'}</figcaption>
              </figure>
            )}
          </Reveal>
        </div>
      </section>

      {/* Vision and mission */}
      {(org.vision || org.mission) && (
        <section id="vision" className="scroll-mt-28 pb-16 sm:pb-24">
          <div className="container-page">
            <Reveal className="mb-10 max-w-2xl"><Heading n={num('vision')} label={tr('Vision and mission')} title={tr('Why we exist')} /></Reveal>
            <div className={`grid gap-5 ${org.vision && org.mission ? 'lg:grid-cols-2' : ''}`}>
              {[{ title: tr('Our vision'), text: org.vision, dark: true }, { title: tr('Our mission'), text: org.mission, dark: false }].filter((c) => c.text).map((c, i) => (
                <Reveal key={c.title} delay={i * 100} className={`relative isolate overflow-hidden rounded-[2rem] p-8 text-white sm:p-12 ${c.dark ? 'bg-ink-950' : 'bg-gradient-to-br from-brand-700 to-brand-900'}`}>
                  <div className="absolute -right-24 -bottom-24 -z-10 h-72 w-72 rounded-full bg-white/[0.06]" aria-hidden />
                  <p className="font-display text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">{c.title}</p>
                  <Prose text={c.text} className="mt-6 font-display text-2xl leading-snug font-medium tracking-tight text-balance sm:text-3xl [&_p]:text-white" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Beliefs */}
      {org.beliefs.length > 0 && (
        <section id="beliefs" className="section scroll-mt-28 bg-slate-50">
          <div className="container-page grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <div className="lg:sticky lg:top-32">
                <Heading n={num('beliefs')} label={tr('What we believe')} title={tr('Our faith')}>
                  <p className="mt-5 max-w-sm text-lg text-slate-600">{tr('The convictions that shape our worship, teaching and life together.')}</p>
                </Heading>
              </div>
            </Reveal>
            <ol className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
              {org.beliefs.map((b, i) => (
                <Reveal as="li" key={i} delay={(i % 4) * 70} className="group flex gap-5 rounded-[1.75rem] bg-white p-6 ring-1 ring-slate-200/80 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-ink-900/5 sm:p-7">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-950 font-display text-sm font-semibold text-gold-400">{i + 1}</span>
                  <p className="leading-relaxed text-ink-950 sm:text-lg">{b}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* History as a timeline of paragraphs */}
      {(org.origins || history.length > 0) && (
        <section id="history" className="section scroll-mt-28">
          <div className="container-page grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <div className="lg:sticky lg:top-32">
                <Heading n={num('history')} label={tr('Our history')} title={tr('Where we came from')} />
                {org.origins && <p className="mt-6 max-w-sm text-lg leading-relaxed text-slate-600">{paragraphs(org.origins)[0]}</p>}
              </div>
            </Reveal>
            <ol className="relative space-y-6 lg:col-span-8 before:absolute before:top-3 before:bottom-3 before:left-[1.1rem] before:w-px before:bg-slate-200">
              {(history.length ? history : paragraphs(org.origins).slice(1)).map((p, i) => (
                <Reveal as="li" key={i} delay={(i % 3) * 70} className="relative pl-14">
                  <span className="absolute top-1 left-0 flex h-9 w-9 items-center justify-center rounded-full bg-white font-display text-xs font-semibold text-brand-700 ring-1 ring-slate-200">{String(i + 1).padStart(2, '0')}</span>
                  <p className={`max-w-3xl leading-relaxed ${i === 0 ? 'font-display text-xl font-medium tracking-tight text-ink-950 sm:text-2xl' : 'text-lg text-slate-600'}`}>{p}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Pastor's welcome */}
      {home.presidentMessage && (
        <section id="pastor" className="scroll-mt-28 pb-16 sm:pb-24">
          <Reveal className="container-page">
            <div className="relative isolate grid gap-10 overflow-hidden rounded-[2.5rem] bg-ink-950 p-8 text-white sm:p-12 lg:grid-cols-12 lg:gap-16 lg:p-16">
              <div className="aurora absolute -top-32 -right-32 -z-10 h-96 w-96 rounded-full bg-brand-700/40 blur-[100px]" aria-hidden />
              <div className="lg:col-span-4">
                <SectionLabel n={num('pastor')} light>{tr('A word of welcome')}</SectionLabel>
                <div className="mt-8 flex items-center gap-4 lg:block">
                  {home.presidentPhotoUrl ? (
                    <Img src={home.presidentPhotoUrl} alt={home.presidentName ?? ''} className="h-20 w-20 shrink-0 rounded-2xl object-cover lg:aspect-[4/5] lg:h-auto lg:w-full lg:max-w-xs lg:rounded-[1.75rem]" />
                  ) : (
                    <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 font-display text-2xl font-semibold" aria-hidden>
                      {(home.presidentName ?? 'P').split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('')}
                    </span>
                  )}
                  <div className="lg:mt-6">
                    {home.presidentName && <p className="font-display text-lg font-semibold">{home.presidentName}</p>}
                    {home.presidentTitle && <p className="text-sm text-white/55">{home.presidentTitle}</p>}
                  </div>
                </div>
              </div>
              <div className="relative lg:col-span-8">
                <svg viewBox="0 0 32 32" className="h-12 w-12 text-gold-400" fill="currentColor" aria-hidden><path d={QUOTE} /></svg>
                <Prose text={home.presidentMessage} className="mt-6 text-lg leading-relaxed [&_p]:text-white/80 [&_p:first-child]:font-display [&_p:first-child]:text-2xl [&_p:first-child]:leading-snug [&_p:first-child]:font-medium [&_p:first-child]:text-white sm:[&_p:first-child]:text-3xl" />
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {/* Leadership: how we are led, with a preview of the people */}
      {(org.leadershipStructure || leaders.length > 0) && (
        <section id="leadership" className="scroll-mt-28 pb-16 sm:pb-24">
          <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-5">
              <Heading n={num('leadership')} label={tr('How we are led')} title={tr('Leadership and structure')} />
              {org.leadershipStructure
                ? <Prose text={org.leadershipStructure} className="mt-6 text-lg [&_p]:text-slate-600" />
                : <p className="mt-6 text-lg leading-relaxed text-slate-600">{tr('Our pastors, elders and staff serve together to care for the church and equip every member for ministry.')}</p>}
              <Link to="/leadership" className="group mt-8 inline-flex items-center gap-3 font-display text-sm font-semibold text-ink-950">
                {tr('Meet all our leaders')}
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 transition duration-300 group-hover:-rotate-45 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white"><ArrowIcon /></span>
              </Link>
            </Reveal>
            {leaders.length > 0 && (
              <div className="grid content-start gap-4 sm:grid-cols-2 lg:col-span-7">
                {leaders.map((s, i) => <Reveal key={s.id} delay={(i % 2) * 80}><StaffRow s={s} /></Reveal>)}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Visit */}
      <section className="container-page pb-16 sm:pb-24">
        <Reveal className="relative isolate grid gap-10 overflow-hidden rounded-[2rem] bg-brand-800 px-6 py-12 text-white sm:rounded-[2.5rem] sm:px-12 sm:py-16 lg:grid-cols-12 lg:items-center">
          <Aurora tone="brand" />
          <div className="lg:col-span-6">
            <SectionLabel light>{tr('Visit us')}</SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{tr('Come as you are. There is a seat for you.')}</h2>
            {org.address && <p className="mt-5 flex items-start gap-2 text-white/75"><PinIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-400" />{org.address}</p>}
            <Link to="/contact" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-display text-sm font-semibold text-ink-950 transition hover:bg-gold-400">{tr('Get directions')} <ArrowIcon className="h-4 w-4" /></Link>
          </div>
          {(org.serviceTimes?.length ?? 0) > 0 && (
            <ul className="divide-y divide-white/15 rounded-[1.5rem] bg-white/[0.07] px-6 ring-1 ring-white/15 backdrop-blur-md lg:col-span-6">
              {org.serviceTimes!.map((t, i) => (
                <li key={i} className="flex items-center justify-between gap-4 py-4">
                  <span>
                    <span className="font-display font-semibold">{tr(t.day)}</span>
                    {t.label && <span className="block text-sm text-white/60">{t.label}</span>}
                  </span>
                  <span className="inline-flex items-center gap-2 font-display text-lg font-semibold"><ClockIcon className="h-4 w-4 text-gold-400" />{serviceTime(t.time)}</span>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </section>
    </>
  );
}
