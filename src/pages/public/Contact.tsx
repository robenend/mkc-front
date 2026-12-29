import { serviceTime } from '../../lib/format';
import { cloneElement, JSX, ReactElement, ReactNode, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { SocialLinks } from '../../components/Layout';
import { Seo } from '../../components/Seo';
import { SubmissionForm } from '../../components/SubmissionForm';
import { Aurora, PageHero, PillButton, Reveal, SectionLabel } from '../../components/modern';
import { MapEmbed } from '../../components/ui';
import { useI18n, useT } from '../../lib/i18n';
import { useSite } from '../../lib/site';

type Tab = 'message' | 'volunteer' | 'prayer';
const TABS: { key: Tab; label: string; intro: string }[] = [
  { key: 'message', label: 'Send a message', intro: 'Questions about services, membership, weddings, dedications or anything else. We usually reply within two working days.' },
  { key: 'volunteer', label: 'Volunteer', intro: 'Tell us how you would like to serve and someone from the ministry team will get in touch.' },
  { key: 'prayer', label: 'Prayer request', intro: 'Our pastoral team would be honoured to pray with you. Requests are seen only by pastoral staff.' },
];

const ICONS = {
  location: (
    <>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />,
  email: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>
  ),
};

/** One cell of the contact panel: icon, small label, the value in large type, and an optional action pinned to the bottom. */
function InfoItem({ icon, label, children, action, className = '' }: { icon: ReactNode; label: string; children: ReactNode; action?: { href: string; text: string; external?: boolean }; className?: string }) {
  return (
    <div className={`group flex flex-col bg-white p-7 sm:p-8 ${className}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-950 text-gold-400 transition-colors group-hover:bg-brand-700 group-hover:text-white">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {icon}
        </svg>
      </span>
      <p className="mt-5 font-display text-[0.6875rem] font-semibold tracking-[0.16em] text-slate-500 uppercase">{label}</p>
      <div className="mt-1.5 space-y-0.5 font-display text-[1.0625rem] leading-snug font-semibold text-balance break-words text-ink-900">{children}</div>
      {action && (
        <a href={action.href} {...(action.external ? { target: '_blank', rel: 'noreferrer' } : {})}
          className="mt-auto inline-flex items-center gap-1.5 self-start pt-5 text-sm font-semibold text-brand-700 hover:gap-2.5 hover:text-brand-800 transition-all">
          {action.text}
          <span aria-hidden>→</span>
        </a>
      )}
    </div>
  );
}

export default function ContactPage() {
  const { t: tr } = useT();
  const { t } = useI18n();
  const { settings } = useSite();
  const { hash } = useLocation();
  const org = settings?.organization;
  const [tab, setTab] = useState<Tab>('message');

  // /contact#volunteer and /contact#prayer open the matching form.
  useEffect(() => {
    const h = hash.replace('#', '') as Tab;
    if (TABS.some((x) => x.key === h)) {
      setTab(h);
      document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  const services = (org?.serviceTimes ?? []).filter((s) => s.day || s.time);
  const hasMap = org?.latitude != null && org?.longitude != null;
  const phones = [org?.phone, org?.altPhone].filter(Boolean) as string[];
  const emails = [org?.email, org?.altEmail].filter(Boolean) as string[];
  const mapQuery = hasMap ? `${org?.latitude},${org?.longitude}` : org?.address;
  const cards = [
    (org?.address || org?.poBox) && (
      <InfoItem key="loc" icon={ICONS.location} label={tr('Visit us')}
        action={mapQuery ? { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`, text: tr('Get directions'), external: true } : undefined}>
        {org?.address && <p>{org.address}</p>}
        {org?.poBox && <p className="text-[0.9375rem] font-medium text-slate-600">{tr('P.O. Box {n}', { n: org.poBox })}</p>}
      </InfoItem>
    ),
    phones.length > 0 && (
      <InfoItem key="phone" icon={ICONS.phone} label={tr('Call us')} action={{ href: `tel:${phones[0].replace(/\s+/g, '')}`, text: tr('Call now') }}>
        {phones.map((p) => <p key={p}><a className="hover:text-brand-700" href={`tel:${p.replace(/\s+/g, '')}`}>{p}</a></p>)}
      </InfoItem>
    ),
    emails.length > 0 && (
      <InfoItem key="email" icon={ICONS.email} label={tr('Email us')} action={{ href: `mailto:${emails[0]}`, text: tr('Write to us') }}>
        {emails.map((e) => <p key={e}><a className="hover:text-brand-700" href={`mailto:${e}`}>{e}</a></p>)}
      </InfoItem>
    ),
    org?.officeHours && (
      <InfoItem key="hours" icon={ICONS.clock} label={tr('Office hours')} action={{ href: '#contact-form', text: tr('Send a message') }}>
        {/* "Monday – Friday, 8:30 AM – 5:00 PM" reads best as days on one line, times on the next. */}
        {org.officeHours.split(/,\s*(?=\d)/).map((line, i, all) => <p key={i} className={all.length > 1 ? 'whitespace-nowrap' : ''}>{line}</p>)}
      </InfoItem>
    ),
  ].filter((c): c is JSX.Element => !!c);
  // An odd count on the two-column (tablet) grid: let the last cell span the row instead of leaving a grey gap.
  if (cards.length % 2 === 1 && cards.length > 1) {
    const last = cards[cards.length - 1];
    cards[cards.length - 1] = cloneElement(last as ReactElement<{ className?: string }>, { className: 'sm:col-span-2 lg:col-span-1' });
  }
  const hasSocial = (settings?.social.links ?? []).length > 0;
  const hasAside = services.length > 0 || hasMap || hasSocial;
  const active = TABS.find((x) => x.key === tab)!;
  const cols = cards.length >= 4 ? 'lg:grid-cols-4' : cards.length === 3 ? 'lg:grid-cols-3' : cards.length === 2 ? 'lg:grid-cols-2' : '';

  return (
    <>
      <Seo title={tr('Contact')} description={tr('Get in touch with {church}: location, phone, email and service times.', { church: org?.name ?? tr('the church') })} />
      <PageHero overlap eyebrow={t('getInTouch')} title={tr('Contact us')} subtitle={tr('We would be glad to hear from you. Visit, call, write or send us a message.')} />

      {cards.length > 0 && (
        <section className="container-page relative z-10 -mt-20 sm:-mt-24">
          {/* One panel with hairline dividers (the 1px gaps show the background), so cells of different
              lengths still read as one even block instead of four half-empty cards. */}
          <Reveal className="is-in"><div className={`grid gap-px overflow-hidden rounded-[2rem] bg-slate-200/80 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/80 sm:grid-cols-2 ${cols}`}>{cards}</div></Reveal>
        </section>
      )}

      <section id="contact-form" className="container-page section scroll-mt-24">
        <div className={`grid gap-8 ${hasAside ? 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' : 'mx-auto max-w-3xl'}`}>
          <div className="rounded-[2rem] bg-white p-6 ring-1 ring-slate-200/80 sm:p-10">
            <SectionLabel>{tr('Write to us')}</SectionLabel>
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-[-0.02em] text-ink-950 sm:text-4xl">{tr('How can we help?')}</h2>
            <div role="tablist" aria-label={tr('Choose a form')} className="mt-6 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
              {TABS.map((x) => (
                <button key={x.key} role="tab" type="button" id={`tab-${x.key}`} aria-selected={tab === x.key} aria-controls="contact-panel"
                  onClick={() => setTab(x.key)}
                  className={`rounded-xl px-2 py-2.5 font-display text-xs leading-tight font-medium transition-colors sm:px-4 sm:text-sm ${
                    tab === x.key ? 'bg-ink-950 text-white shadow-sm' : 'text-slate-600 hover:text-ink-900'
                  }`}>
                  {tr(x.label)}
                </button>
              ))}
            </div>
            <div id="contact-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-6">
              <p className="mb-6 text-slate-600">{tr(active.intro)}</p>
              {tab === 'message' && <SubmissionForm key="c" type="CONTACT" />}
              {tab === 'volunteer' && <SubmissionForm key="v" type="VOLUNTEER" />}
              {tab === 'prayer' && <SubmissionForm key="p" type="PRAYER" />}
            </div>
          </div>

          {hasAside && (
            <aside className="space-y-5 self-start lg:sticky lg:top-28">
              {services.length > 0 && (
                <div className="relative isolate overflow-hidden rounded-[2rem] bg-ink-950 p-7 text-white sm:p-8">
                  <div className="absolute -top-20 -right-20 -z-10 h-56 w-56 rounded-full bg-brand-700/40 blur-3xl" aria-hidden />
                  <h2 className="font-display text-lg font-semibold">{t('serviceTimes')}</h2>
                  <ul className="mt-4 divide-y divide-white/10">
                    {services.map((s, i) => (
                      <li key={i} className="flex items-baseline justify-between gap-4 py-3">
                        <span>
                          <span className="font-semibold">{tr(s.day)}</span>
                          {s.label && <span className="block text-sm text-white/70">{s.label}</span>}
                        </span>
                        <span className="font-display text-lg font-semibold whitespace-nowrap">{serviceTime(s.time)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {hasMap && (
                <div className="overflow-hidden rounded-[2rem]">
                  <MapEmbed lat={org?.latitude} lng={org?.longitude} title={tr('Map to {church}', { church: org?.name ?? tr('the church') })} />
                </div>
              )}
              {hasSocial && (
                <div className="rounded-[2rem] bg-slate-50 p-7 ring-1 ring-slate-200/70">
                  <h2 className="font-display text-lg font-semibold text-ink-900">{tr('Follow us')}</h2>
                  <p className="mt-1 mb-4 text-sm text-slate-600">{tr('Sermons, announcements and live services.')}</p>
                  <SocialLinks tone="light" />
                </div>
              )}
            </aside>
          )}
        </div>
      </section>

      <section className="pb-16 sm:pb-24">
        <Reveal className="container-page">
          <div className="relative isolate grid overflow-hidden rounded-[2.5rem] text-white md:grid-cols-2">
            <Aurora tone="brand" />
            <div className="p-8 sm:p-12">
              <SectionLabel light>{tr('Give')}</SectionLabel>
              <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{tr('Support our ministry')}</h2>
              <p className="mt-3 max-w-md text-white/75">{tr('Your gift supports worship, outreach and community programs.')}</p>
              <Link to="/giving" className="mt-8 inline-block"><PillButton>{t('giveNow')}</PillButton></Link>
            </div>
            <div className="border-t border-white/10 p-8 sm:p-12 md:border-t-0 md:border-l">
              <SectionLabel light>{tr('Serve')}</SectionLabel>
              <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl">{tr('Become a volunteer')}</h2>
              <p className="mt-3 max-w-md text-white/75">{tr('Use your gifts to serve the church family and the community around us.')}</p>
              <Link to="/contact#volunteer" className="mt-8 inline-flex rounded-full border border-white/30 px-6 py-3 font-display text-sm font-semibold transition hover:border-white hover:bg-white/10">{tr('Offer to serve')}</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
