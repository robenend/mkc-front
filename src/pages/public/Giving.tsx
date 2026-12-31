import { useSeen } from '../../lib/reach';
import { CampaignsSkeleton } from '../../components/skeletons';
import { BrandLoader } from '../../components/BrandLoader';
import { FormEvent, ReactNode, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { CampaignCard, CampaignSummary } from '../../components/cards';
import { Seo } from '../../components/Seo';
import { ArrowIcon, Aurora, PageHero, Reveal, SectionHead, SectionLabel, ShareButtons } from '../../components/modern';
import { ErrorState, Img, Pagination, Prose, usePageParam, fill } from '../../components/ui';
import { api, ApiError, Page, qs, useApi } from '../../lib/api';
import { FormAlert, SubmitButton } from '../../components/feedback';
import { formatDate, formatMoney } from '../../lib/format';
import { useSite } from '../../lib/site';
import { useT } from '../../lib/i18n';

const SUPPORTS = [
  { title: 'Worship and teaching', text: 'Sunday services, Bible studies and discipleship in three languages.' },
  { title: 'Pastoral care', text: 'Visits, counselling and support for families in hard times.' },
  { title: 'Children and youth', text: 'Sunday school, youth programmes and camps for the next generation.' },
  { title: 'Outreach and missions', text: 'Evangelism, church planting and care for neighbours in need.' },
];

function GiveIcon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}
const ICONS = {
  card: 'M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9ZM3 10h18M7 15h3',
  bank: 'M3 10 12 4l9 6M5 10v8m4.5-8v8m5-8v8M19 10v8M3 20h18',
  hand: 'M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10Z',
};

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group border-b border-slate-200 py-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-lg font-semibold text-ink-950">
        {q}
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 transition group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <div className="mt-3 max-w-3xl leading-relaxed text-slate-600">{children}</div>
    </details>
  );
}

export function GivingPage() {
  const { t: tr } = useT();
  const { settings } = useSite();
  const [page, setPage] = usePageParam();
  const { data, error, loading, reload } = useApi<Page<CampaignSummary>>(`/public/campaigns${qs({ page })}`);
  const { data: options } = useApi<{ online: boolean }>('/public/giving/options');
  const online = !!options?.online;
  const instructions = settings?.giving.instructions;
  const ways = [
    { icon: ICONS.card, title: online ? tr('Give online') : tr('Pledge online'), text: online ? tr('Quick and secure through our payment provider.') : tr('Record your gift here, then complete it by bank transfer.'), href: '#give' },
    { icon: ICONS.bank, title: tr('Bank transfer'), text: instructions ? tr('Use the account details below and add your reference.') : tr('Ask the church office for our account details.'), href: instructions ? '#other-ways' : '/contact' },
    { icon: ICONS.hand, title: tr('In person'), text: tr('Give during any Sunday service or at the church office.'), href: '/contact' },
  ];
  return (
    <>
      <Seo title={tr('Give')} description={tr('Support the ministry and mission of the church.')} />
      <PageHero
        overlap
        crumbs={[{ to: '/', label: tr('Home') }, { label: tr('Give') }]}
        title={tr('Give with joy')}
        subtitle={settings?.homepage.givingCallToAction ?? tr('Thank you for supporting the ministry and mission of the church.')}
      >
        <figure className="mt-8 max-w-xl border-l-2 border-gold-400/70 pl-5">
          <blockquote className="font-display text-lg leading-snug text-white/85">{tr('“Each of you should give what you have decided in your heart to give, not reluctantly or under compulsion, for God loves a cheerful giver.”')}</blockquote>
          <figcaption className="mt-2 text-xs font-semibold tracking-[0.16em] text-gold-400 uppercase">{tr('2 Corinthians 9:7')}</figcaption>
        </figure>
      </PageHero>

      {/* Ways to give, overlapping the hero */}
      <div className="container-page relative z-10 -mt-20 sm:-mt-24">
        <Reveal className="is-in grid gap-2 rounded-[2rem] bg-white p-2 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 md:grid-cols-3">
          {ways.map((w) => {
            const inner = (
              <>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-950 text-gold-400"><GiveIcon d={w.icon} /></span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-display text-lg font-semibold text-ink-950">{w.title}<ArrowIcon className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-700" /></span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-600">{w.text}</span>
                </span>
              </>
            );
            const cls = 'group flex gap-4 rounded-[1.5rem] p-5 transition hover:bg-slate-50 sm:p-6';
            return w.href.startsWith('#') ? <a key={w.title} href={w.href} className={cls}>{inner}</a> : <Link key={w.title} to={w.href} className={cls}>{inner}</Link>;
          })}
        </Reveal>
      </div>

      {/* General fund */}
      <section id="give" className="section scroll-mt-28">
        <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5 xl:col-span-6">
            <SectionLabel>{tr('General fund')}</SectionLabel>
            <h2 className="mt-5 font-display text-4xl font-semibold tracking-[-0.03em] text-ink-950 sm:text-5xl">{tr('What your gift makes possible')}</h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">{tr('Your gift to the general fund supports the whole life of the church throughout the year.')}</p>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {SUPPORTS.map((x, i) => (
                <li key={x.title} className="rounded-[1.5rem] border border-slate-200 bg-white p-6">
                  <span className="font-display text-sm font-semibold tracking-[0.2em] text-brand-700">{String(i + 1).padStart(2, '0')}</span>
                  <p className="mt-3 font-display text-lg font-semibold text-ink-950">{tr(x.title)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{tr(x.text)}</p>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-7 xl:col-span-6">
            <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 p-2 lg:sticky lg:top-28">
              <Aurora />
              <div className="flex items-center justify-between gap-4 px-6 pt-5 pb-4 text-white">
                <p className="font-display text-lg font-semibold">{tr('Give to the church')}</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs text-white/80 ring-1 ring-white/15">
                  <GiveIcon d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z" /> {online ? tr('Secure payment') : tr('Pledge and transfer')}
                </span>
              </div>
              <div className="rounded-[1.6rem] bg-white p-6 sm:p-8">
                <GiftForm currency={settings?.giving.defaultCurrency ?? 'ETB'} />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Campaigns */}
      {(loading || error || (data?.items.length ?? 0) > 0) && (
        <section className="bg-slate-50 py-16 sm:py-24">
          <div className="container-page">
            <SectionHead eyebrow={tr('Campaigns')} title={tr('Give to a special project')} size="md" />
            {loading && <CampaignsSkeleton />}
            {error && <ErrorState error={error} onRetry={reload} />}
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data?.items.map((c, i) => <Reveal key={c.id} delay={(i % 3) * 80} className="h-full"><CampaignCard c={c} /></Reveal>)}
            </div>
            {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} label={tr('campaigns')} />}
          </div>
        </section>
      )}

      {/* Other ways and questions */}
      <section className="section">
        <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            {instructions ? (
              <div id="other-ways" className="scroll-mt-28 rounded-[2rem] bg-slate-50 p-8 ring-1 ring-slate-200/70 sm:p-10">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-950 text-gold-400"><GiveIcon d={ICONS.bank} /></span>
                <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink-950">{tr('Bank transfer and other ways')}</h2>
                <Prose text={instructions} className="mt-4 [&_p]:text-slate-700" />
              </div>
            ) : (
              <div>
                <SectionLabel>{tr('Questions')}</SectionLabel>
                <h2 className="mt-5 font-display text-4xl font-semibold tracking-[-0.03em] text-ink-950">{tr('Giving, answered')}</h2>
                <p className="mt-4 text-lg text-slate-600">{tr('Anything else?')} <Link to="/contact" className="link">{tr('Contact the church office')}</Link></p>
              </div>
            )}
          </Reveal>
          <Reveal delay={100} className="lg:col-span-7">
            {instructions && <h2 className="mb-2 font-display text-2xl font-semibold tracking-tight text-ink-950">{tr('Giving, answered')}</h2>}
            <div className="border-t border-slate-200">
              <Faq q={tr('Is giving online safe?')}>
                {online
                  ? tr('Yes. You complete your gift on our payment provider’s secure page. The church never sees your card or account details.')
                  : tr('Online payment is not switched on yet. When you pledge here we record your gift and give you a reference to use with your bank transfer.')}
              </Faq>
              <Faq q={tr('Will I get a receipt?')}>{tr('After you give you will see a confirmation with your reference number, which you can print. Completed online gifts get a receipt number.')}</Faq>
              <Faq q={tr('Can I give anonymously?')}>{tr('Yes. Tick “Give anonymously” and your name will not be shown with your gift.')}</Faq>
              <Faq q={tr('Can I give to a specific project?')}>{tr('Yes. Choose one of the campaigns above. Gifts to the general fund support every part of church life.')}</Faq>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

interface CampaignDetail extends CampaignSummary {
  description?: string | null; bankInstructions?: string | null; allowOnline: boolean; active: boolean; startsAt?: string | null;
}

export function CampaignPage() {
  const { t: tr } = useT();
  const { slug } = useParams();
  const { data: c, error, loading, reload } = useApi<CampaignDetail>(`/public/campaigns/${slug}`);
  useSeen('Campaign', c?.id);
  if (loading) return <div className="container-page"><BrandLoader /></div>;
  if (error || !c) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  const goal = c.goalAmount ? Number(c.goalAmount) : null;
  const pct = goal && c.raised !== null ? Math.min(100, Math.round((c.raised / goal) * 100)) : null;
  return (
    <>
      <Seo title={c.title} description={c.summary} image={c.imageUrl} />
      <PageHero crumbs={[{ to: '/', label: tr('Home') }, { to: '/giving', label: tr('Give') }, { label: c.title }]} title={c.title} subtitle={c.summary} size="sm" overlap={!!c.imageUrl}>
        {pct !== null && goal && (
          <div className="mt-10 max-w-xl">
            <div className="flex items-end justify-between gap-4">
              <p className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{formatMoney(c.raised!, c.currency)}</p>
              <p className="font-display text-lg font-semibold text-gold-400">{pct}%</p>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={tr('Progress of {name}', { name: c.title })}>
              <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-gold-400" style={{ width: `${Math.max(pct, 2)}%` }} />
            </div>
            <p className="mt-3 text-sm text-white/65">{[tr('raised of {goal}', { goal: formatMoney(goal, c.currency) }), c.donors && tr(c.donors === 1 ? '{n} gift' : '{n} gifts', { n: c.donors }), c.endsAt && tr(c.active ? 'Ends {date}' : 'Ended {date}', { date: formatDate(c.endsAt) })].filter(Boolean).join(' · ')}</p>
          </div>
        )}
        {pct === null && c.endsAt && <p className="mt-6 text-sm text-white/70">{tr(c.active ? 'Ends {date}' : 'Ended {date}', { date: formatDate(c.endsAt) })}</p>}
      </PageHero>
      <div className={`container-page relative z-10 grid gap-12 pb-16 sm:pb-24 lg:grid-cols-12 lg:gap-14 ${c.imageUrl ? '-mt-24 sm:-mt-28' : 'pt-16 sm:pt-24'}`}>
        <article className="min-w-0 lg:col-span-7">
          {c.imageUrl && (
            <Reveal className="is-in mb-12 overflow-hidden rounded-[2rem] shadow-2xl shadow-ink-950/30">
              <Img src={c.imageUrl} alt={c.imageAlt} className="aspect-[16/9] w-full object-cover" eager />
            </Reveal>
          )}
          <div className="max-w-3xl">
            <Prose text={c.description ?? c.summary} className="text-lg leading-relaxed [&_p]:text-slate-700 [&_p:first-child]:font-display [&_p:first-child]:text-2xl [&_p:first-child]:leading-snug [&_p:first-child]:font-medium [&_p:first-child]:tracking-tight [&_p:first-child]:text-ink-950" />
            {c.bankInstructions && (
              <section className="mt-12 rounded-[1.75rem] bg-slate-50 p-6 ring-1 ring-slate-200/70 sm:p-8">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-950 text-gold-400"><GiveIcon d={ICONS.bank} /></span>
                <h2 className="mt-4 font-display text-lg font-semibold text-ink-950">{tr('Bank transfer and other ways to give')}</h2>
                <Prose text={c.bankInstructions} className="mt-3 [&_p]:text-slate-700" />
              </section>
            )}
            <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-display text-sm font-semibold text-ink-950">{tr('Share this campaign')}</p>
              <ShareButtons title={c.title} />
            </div>
          </div>
        </article>
        <aside className="lg:col-span-5">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 p-2 lg:sticky lg:top-28">
            <Aurora />
            <p className="px-6 pt-5 pb-4 font-display text-lg font-semibold text-white">{tr('Give to this campaign')}</p>
            <div className="rounded-[1.6rem] bg-white p-6 sm:p-8">
              {c.active ? (
                <GiftForm campaignSlug={c.slug} currency={c.currency} />
              ) : (
                <p className="rounded-2xl bg-slate-100 p-4 text-sm">{tr('This campaign is no longer accepting gifts. Thank you to everyone who gave.')} <Link className="link" to="/giving">{tr('See current campaigns')}</Link></p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}

const PRESETS = [500, 1000, 2500, 5000];

function GiftForm({ campaignSlug, currency }: { campaignSlug?: string; currency: string }) {
  const { t: tr } = useT();
  const { data: options } = useApi<{ online: boolean }>('/public/giving/options');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pledge, setPledge] = useState<{ txRef: string; receiptId: string; instructions: string | null } | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busyRef.current) return; // one gift per click
    if (!(Number(amount) > 0)) return setError('Enter the amount you would like to give.');
    const form = new FormData(e.currentTarget);
    busyRef.current = true;
    setBusy(true);
    setError(null);
    let redirecting = false;
    try {
      const res = await api<{ txRef: string; receiptId?: string; checkoutUrl: string | null; instructions: string | null }>('/public/giving/checkout', {
        method: 'POST',
        json: {
          campaignSlug,
          amount: Number(amount),
          currency,
          donorName: form.get('donorName'),
          donorEmail: form.get('donorEmail'),
          donorPhone: form.get('donorPhone'),
          anonymous: form.get('anonymous') === 'on',
        },
      });
      if (res.checkoutUrl && /^https:\/\//.test(res.checkoutUrl)) {
        redirecting = true; // stay disabled while the browser leaves for the payment page
        window.location.assign(res.checkoutUrl); // hand off to the payment provider's secure page
        return;
      }
      setPledge({ txRef: res.txRef, receiptId: res.receiptId ?? res.txRef, instructions: res.instructions });
    } catch (err) {
      setError(err instanceof ApiError ? (err.issues[0]?.message ?? err.message) : tr('Could not start your gift. Please try again.'));
    } finally {
      if (!redirecting) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  }

  if (pledge) {
    return (
      <div role="status" className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-900">
        <p className="font-semibold">{tr('Thank you! Your pledge has been recorded.')}</p>
        <p>{fill(tr('Reference: {ref}. Please include this reference with your transfer.'), { ref: <strong>{pledge.txRef}</strong> })}</p>
        {pledge.instructions && <Prose text={pledge.instructions} />}
        <Link to={`/giving/receipt/${pledge.receiptId}`} className="link">{tr('View confirmation')}</Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} aria-busy={busy}>
     <fieldset disabled={busy} className="space-y-4">
      <FormAlert error={error} onDismiss={() => setError(null)} />
      <fieldset>
        <legend className="label">{tr('Amount ({currency})', { currency })}</legend>
        <div className="mb-2 grid grid-cols-4 gap-2">
          {PRESETS.map((p) => (
            <button type="button" key={p} aria-pressed={amount === String(p)} onClick={() => setAmount(String(p))}
              className="option-tile">
              {p.toLocaleString()}
            </button>
          ))}
        </div>
        <label htmlFor="gift-amount" className="sr-only">{tr('Other amount')}</label>
        <input id="gift-amount" className="input" type="number" min={1} step="any" inputMode="decimal" required value={amount}
          onChange={(e) => setAmount(e.target.value)} placeholder={tr('Other amount')} />
      </fieldset>
      <div>
        <label className="label" htmlFor="gift-name">{tr('Name')}</label>
        <input className="input" id="gift-name" name="donorName" autoComplete="name" placeholder={tr('Your full name')} maxLength={120} />
      </div>
      <div>
        <label className="label" htmlFor="gift-email">{tr('Email')} {options?.online ? '' : <span className="font-normal text-stone-500">{tr('(optional)')}</span>}</label>
        <input className="input" id="gift-email" name="donorEmail" type="email" autoComplete="email" placeholder="you@example.com" maxLength={200} />
      </div>
      <div>
        <label className="label" htmlFor="gift-phone">{tr('Phone')} <span className="font-normal text-stone-500">{tr('(optional)')}</span></label>
        <input className="input" id="gift-phone" name="donorPhone" type="tel" autoComplete="tel" placeholder="+251 9XX XXX XXX" maxLength={50} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="anonymous" /> {tr('Give anonymously')}
      </label>
      <SubmitButton className="btn-primary w-full" pending={busy} disabled={!amount}
        pendingLabel={options?.online ? tr('Connecting to secure payment…') : tr('Recording your pledge…')}>
        {options?.online ? tr('Continue to secure payment') : tr('Pledge gift')}
      </SubmitButton>
      <p className="text-xs text-stone-500">
        {options?.online
          ? tr('You will be taken to our payment provider to complete your gift securely. We never see your card or account details.')
          : tr('Your pledge is recorded and you will receive bank transfer instructions.')}
      </p>
     </fieldset>
    </form>
  );
}

interface Receipt {
  txRef: string; status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED'; amount: string; currency: string; method: string;
  receiptNumber: string | null; donorName: string | null; date: string; campaign: { title: string; slug: string } | null; instructions: string | null;
}

export function ReceiptPage() {
  const { t: tr } = useT();
  const { receiptId } = useParams();
  const { data: r, error, loading, reload } = useApi<Receipt>(`/public/giving/receipt/${receiptId}`);
  if (loading) return <div className="container-page"><BrandLoader label={tr('Confirming your gift…')} /></div>;
  if (error || !r) return <div className="container-page section"><ErrorState error={error} onRetry={reload} /></div>;
  const heading = { COMPLETED: tr('Thank you for your gift'), PENDING: r.method === 'ONLINE' ? tr('Your payment is being confirmed') : tr('Thank you for your pledge'), FAILED: tr('Payment not completed'), REFUNDED: tr('Gift refunded') }[r.status];
  return (
    <>
      <Seo title={tr('Gift confirmation')} noindex />
      <div className="container-page section">
        <div className="mx-auto max-w-xl rounded-[2rem] bg-white p-8 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 sm:p-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink-950">{heading}</h1>
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-stone-500">{tr('Amount')}</dt><dd className="font-semibold">{formatMoney(r.amount, r.currency)}</dd>
            {r.campaign && (<><dt className="text-stone-500">{tr('Campaign')}</dt><dd><Link className="link" to={`/giving/${r.campaign.slug}`}>{r.campaign.title}</Link></dd></>)}
            {r.donorName && (<><dt className="text-stone-500">{tr('Name')}</dt><dd>{r.donorName}</dd></>)}
            <dt className="text-stone-500">{tr('Date')}</dt><dd>{formatDate(r.date)}</dd>
            <dt className="text-stone-500">{tr('Reference')}</dt><dd className="font-mono">{r.txRef}</dd>
            {r.receiptNumber && (<><dt className="text-stone-500">{tr('Receipt no.')}</dt><dd className="font-mono">{r.receiptNumber}</dd></>)}
          </dl>
          {r.instructions && <Prose text={r.instructions} className="mt-6 rounded-2xl bg-slate-50 p-5 text-sm" />}
          {r.status === 'PENDING' && r.method === 'ONLINE' && <button className="btn-secondary mt-6" onClick={reload}>{tr('Check again')}</button>}
          {r.status === 'FAILED' && <Link className="btn-primary mt-6" to={r.campaign ? `/giving/${r.campaign.slug}` : '/giving'}>{tr('Try again')}</Link>}
          {r.status === 'COMPLETED' && <button className="btn-secondary mt-6" onClick={() => window.print()}>{tr('Print receipt')}</button>}
        </div>
      </div>
    </>
  );
}
