import { serviceTime } from '../lib/format';
import { PoweredBy } from './PoweredBy';
import { CSSProperties, ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Lang, LANGUAGES, StringKey, useI18n, useT } from '../lib/i18n';
import { isExternal, safeHref } from '../lib/safeUrl';
import { prefetch } from '../lib/api';
import { useSeen } from '../lib/reach';
import { DEFAULT_LOGO, DEFAULT_LOGO_LIGHT, SiteLink, useLanguages, useSite } from '../lib/site';
import { HeroProvider, useHeroIsDark } from './modern';
import { Select } from './Select';
import { SOCIAL_LABELS, SocialIcon } from './SocialIcon';

const NAV: { to: string; key: StringKey }[] = [
  { to: '/', key: 'home' },
  { to: '/about', key: 'about' },
  { to: '/ministries', key: 'ministries' },
  { to: '/sermons', key: 'sermons' },
  { to: '/events', key: 'events' },
  { to: '/news', key: 'news' },
  { to: '/contact', key: 'contact' },
];

/** As listed in the API's reach/reach.controller.ts. */
const MAIN_PAGES = ['home', 'about', 'leadership', 'ministries', 'sermons', 'events', 'news', 'giving', 'contact', 'prayer', 'join', 'privacy'];

/** The data each main page loads first (same addresses the pages request), for prefetching. */
const PAGE_DATA: Record<string, string> = {
  '/': '/public/home',
  '/sermons': '/public/sermons?page=1',
  '/events': '/public/events?when=upcoming&page=1',
  '/news': '/public/news?page=1',
  '/ministries': '/public/ministries?page=1',
  '/leadership': '/public/staff?page=1',
  '/giving': '/public/campaigns?page=1',
};
/** Props for a link: start loading the page's data as soon as the visitor points at, focuses or touches it. */
const preload = (to: string) => {
  const go = () => prefetch(PAGE_DATA[to]);
  return { onMouseEnter: go, onFocus: go, onTouchStart: go };
};

export function SmartLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const safe = safeHref(href);
  if (!safe) return null;
  return isExternal(safe) ? (
    <a href={safe} className={className} target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : (
    <Link to={safe} className={className}>
      {children}
    </Link>
  );
}

/** Official social profiles as round icon buttons. */
export function SocialLinks({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const { t: tr } = useT();
  const { settings } = useSite();
  const links = (settings?.social.links ?? []).filter((l) => safeHref(l.href));
  if (links.length === 0) return null;
  const cls =
    tone === 'dark'
      ? 'bg-white/10 text-white hover:bg-brand-700'
      : 'bg-slate-100 text-ink-900 hover:bg-brand-700 hover:text-white';
  return (
    <ul className="flex flex-wrap gap-2" aria-label={tr('Social media')}>
      {links.map((l, i) => {
        const name = l.label || SOCIAL_LABELS[l.platform] || tr('Link');
        return (
          <li key={i}>
            <a href={safeHref(l.href)} target="_blank" rel="noreferrer" title={name}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${cls}`}>
              <SocialIcon platform={l.platform} />
              <span className="sr-only">{name}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Interface language picker in the nav bar. */
function LanguageSelect({ className = '' }: { className?: string }) {
  const { t, lang, setLang } = useI18n();
  const languages = useLanguages();
  // Short codes on phones so the header keeps room for search and the menu button.
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 640px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  if (languages.length < 2) return null;
  return (
    <Select
      variant="pill"
      align="end"
      aria-label={t('language')}
      className={className}
      value={lang}
      onChange={(v) => setLang(v as Lang)}
      icon={
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20" />
        </svg>
      }
      display={(o) => (wide ? o?.label : LANGUAGES.find((l) => l.code === o?.value)?.short)}
      options={languages.map((l) => ({ value: l.code, label: l.name, hint: l.hint, lang: l.code }))}
    />
  );
}

/** Header and footer share the page container. */
function useContainer() {
  return 'container-page';
}

const SearchGlyph = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
const ArrowGlyph = ({ className = 'h-4 w-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/**
 * Floating header. On the home page it starts transparent over the dark hero (white text, light logo)
 * and becomes a frosted-glass bar once the visitor scrolls; elsewhere it is always the glass bar.
 */
function Header() {
  const { t: tr } = useT();
  const container = useContainer();
  const { t } = useI18n();
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const org = settings?.organization;
  const heroIsDark = useHeroIsDark();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Transparent "dark" look at the top of pages that open with a dark hero, while the menu is closed.
  const dark = heroIsDark && !scrolled && !open;
  const logo = dark ? settings?.theme.logoLightUrl || DEFAULT_LOGO_LIGHT : settings?.theme.logoUrl || DEFAULT_LOGO;

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3 py-2 font-display text-[0.8125rem] font-medium whitespace-nowrap transition-colors xl:px-4 xl:text-sm ${
      dark
        ? isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
        : isActive ? 'bg-ink-950 text-white' : 'text-ink-900 hover:bg-ink-950/5'
    }`;
  const mobileClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between rounded-2xl px-4 py-3 font-display text-base font-medium ${isActive ? 'bg-ink-950 text-white' : 'text-ink-900 hover:bg-slate-100'}`;
  const iconBtn = `flex h-10 w-10 items-center justify-center rounded-full transition-colors ${dark ? 'text-white hover:bg-white/10' : 'text-ink-900 hover:bg-ink-950/5'}`;

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-[padding] duration-300 ${dark ? 'pt-3 sm:pt-5' : 'pt-2 sm:pt-3'}`}>
      <div className={container}>
        <div
          className={`flex h-16 items-center justify-between gap-3 rounded-full pr-2 pl-4 transition-all duration-300 sm:h-[4.5rem] sm:pl-6 ${
            dark
              ? 'bg-transparent ring-1 ring-white/0'
              : 'bg-white/80 shadow-[0_8px_32px_-12px_rgba(0,21,47,0.18)] ring-1 ring-slate-200/70 backdrop-blur-xl backdrop-saturate-150'
          }`}
        >
          <Link to="/" className="flex min-w-0 shrink-0 items-center">
            <img src={logo} alt={org?.name || tr('Home')} className="h-9 w-auto object-contain min-[380px]:h-10 sm:h-12" />
          </Link>

          <nav aria-label={tr('Main')} className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={navClass} {...preload(n.to)}>
                {t(n.key)}
              </NavLink>
            ))}
            {settings?.navigation.extraLinks.map((l) => (
              <SmartLink key={l.href} href={l.href} className={navClass({ isActive: false })}>
                {l.label}
              </SmartLink>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5">
            <LanguageSelect
              className={dark ? '[&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-white [&>button]:hover:bg-white/15 [&>button>span:first-child]:text-gold-400 [&>button>svg]:text-white/60' : ''}
            />
            <Link to="/search" className={iconBtn} aria-label={t('search')}>
              <SearchGlyph />
            </Link>
            <Link
              to="/giving"
              className={`group hidden items-center gap-2 rounded-full py-1.5 pr-1.5 pl-5 font-display text-sm font-semibold transition sm:inline-flex ${
                dark ? 'bg-white text-ink-950 hover:bg-gold-400' : 'bg-brand-700 text-white shadow-lg shadow-brand-700/25 hover:bg-brand-800'
              }`}
            >
              {t('giving')}
              <span className={`flex h-8 w-8 items-center justify-center rounded-full transition-transform group-hover:-rotate-45 ${dark ? 'bg-brand-700 text-white' : 'bg-white/20'}`}>
                <ArrowGlyph />
              </span>
            </Link>
            <button className={`${iconBtn} lg:hidden`} aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
              <span className="sr-only">{open ? t('close') : t('menu')}</span>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h10" />}
              </svg>
            </button>
          </div>
        </div>

        {open && (
          <nav id="mobile-nav" aria-label={tr('Main')} className="menu-pop mt-2 max-h-[calc(100svh-6rem)] overflow-y-auto rounded-[1.75rem] bg-white p-3 shadow-2xl shadow-ink-950/20 ring-1 ring-slate-200/70 lg:hidden">
            <form
              role="search"
              className="mb-2"
              onSubmit={(e) => {
                e.preventDefault();
                navigate(`/search?q=${encodeURIComponent(query)}`);
              }}
            >
              <label htmlFor="mobile-search" className="sr-only">{t('search')}</label>
              <input id="mobile-search" type="search" className="input-search rounded-2xl" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} />
            </form>
            {[...NAV, { to: '/leadership', key: 'leadership' as StringKey }, { to: '/prayer', key: 'prayer' as StringKey }, { to: '/join', key: 'join' as StringKey }].map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className={mobileClass} {...preload(n.to)}>
                {t(n.key)}
                <ArrowGlyph className="h-4 w-4 opacity-40" />
              </NavLink>
            ))}
            <Link to="/giving" className="mt-2 flex items-center justify-between rounded-2xl bg-brand-700 px-4 py-3.5 font-display font-semibold text-white">
              {t('giving')} <ArrowGlyph />
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}

function FooterHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 font-display text-[0.6875rem] font-semibold tracking-[0.2em] text-gold-400 uppercase">
      <span className="h-px w-6 bg-gold-400/50" aria-hidden />
      {children}
    </h2>
  );
}

function Footer() {
  const { t: tr } = useT();
  const container = useContainer();
  const { t } = useI18n();
  const { settings } = useSite();
  const org = settings?.organization;
  const logo = settings?.theme.logoLightUrl || DEFAULT_LOGO_LIGHT;
  const parentHref = org?.parentUrl ? safeHref(org.parentUrl) : undefined;
  const services = (org?.serviceTimes ?? []).filter((s) => s.day || s.time);

  // Staff-defined columns from Settings → Footer; sensible defaults until they add their own.
  const configured = (settings?.footer.columns ?? []).filter((c) => c.links.length > 0);
  const columns: { title: string; links: SiteLink[] }[] =
    configured.length > 0
      ? configured
      : [
          {
            title: tr('Explore'),
            links: [
              { label: t('about'), href: '/about' },
              { label: t('ministries'), href: '/ministries' },
              { label: t('sermons'), href: '/sermons' },
              { label: t('events'), href: '/events' },
              { label: t('news'), href: '/news' },
            ],
          },
          {
            title: tr('Get involved'),
            links: [
              { label: t('leadership'), href: '/leadership' },
              { label: t('prayer'), href: '/prayer' },
              { label: t('join'), href: '/join' },
              { label: t('giving'), href: '/giving' },
              { label: t('contact'), href: '/contact' },
            ],
          },
        ];

  const hasContact = !!(org?.address || org?.phone || org?.email || org?.officeHours);
  return (
    <footer className="relative isolate overflow-hidden rounded-t-[1.75rem] bg-ink-950 text-sm text-white/60 sm:rounded-t-[2rem]">
      {/* Same drifting light and fine grid as the home page hero, kept subtle. */}
      <div className="absolute inset-0 -z-10" aria-hidden>
        <div className="aurora absolute -top-32 -left-24 h-80 w-80 rounded-full bg-brand-700/25 blur-[100px]" />
        <div className="aurora-slow absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-ink-700/50 blur-[100px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_65%)]" />
      </div>

      <div
        className={`${container} grid grid-cols-2 gap-x-6 gap-y-9 py-10 sm:py-12 lg:grid-cols-[minmax(0,1.5fr)_repeat(var(--cols),minmax(0,0.8fr))_minmax(0,1.5fr)] lg:gap-10`}
        style={{ '--cols': columns.length } as CSSProperties}
      >
        <div className="col-span-2 space-y-4 lg:col-span-1">
          <Link to="/" className="inline-block">
            <img src={logo} alt={org?.name || tr('Home')} className="h-11 w-auto object-contain sm:h-12" />
          </Link>
          {(settings?.footer.text || org?.tagline) && <p className="max-w-xs leading-relaxed">{settings?.footer.text || org?.tagline}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link to="/contact" className="group inline-flex items-center gap-2 rounded-full bg-white py-1.5 pr-1.5 pl-4 font-display text-[0.8125rem] font-semibold text-ink-950 transition hover:bg-gold-400">
              {t('planVisit')}
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-700 text-white transition-transform group-hover:-rotate-45"><ArrowGlyph className="h-3.5 w-3.5" /></span>
            </Link>
            <SocialLinks tone="dark" />
          </div>
        </div>

        {columns.map((col, i) => (
          <nav key={i} aria-label={col.title}>
            <FooterHeading>{col.title}</FooterHeading>
            <ul className="space-y-2">
              {col.links.map((l, j) => (
                <li key={j}>
                  <SmartLink href={l.href} className="group inline-flex items-center transition-colors hover:text-white">
                    <ArrowGlyph className="h-3 w-0 -translate-x-1 opacity-0 transition-all duration-300 group-hover:mr-1.5 group-hover:w-3 group-hover:translate-x-0 group-hover:text-gold-400 group-hover:opacity-100" />
                    {l.label}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="col-span-2 lg:col-span-1">
          <FooterHeading>{t('visitUs')}</FooterHeading>
          {hasContact || services.length > 0 ? (
            <address className="space-y-3 not-italic">
              {org?.address && <p className="text-white/80">{org.address}</p>}
              {(org?.phone || org?.email) && (
                <p className="flex flex-wrap gap-x-4 gap-y-1">
                  {org?.phone && <a href={`tel:${org.phone.replace(/\s/g, '')}`} className="font-semibold text-white transition-colors hover:text-gold-400">{org.phone}</a>}
                  {org?.email && <a href={`mailto:${org.email}`} className="break-all text-white transition-colors hover:text-gold-400">{org.email}</a>}
                </p>
              )}
              {services.length > 0 && (
                <ul className="divide-y divide-white/10 border-y border-white/10">
                  {services.map((s, i) => (
                    <li key={i} className="flex items-baseline justify-between gap-3 py-1.5">
                      <span className="min-w-0 truncate">
                        <span className="text-white/85">{tr(s.day)}</span>
                        {s.label && <span className="hidden text-white/45 sm:inline"> · {s.label}</span>}
                      </span>
                      <span className="shrink-0 font-display font-semibold text-white">{serviceTime(s.time)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {org?.officeHours && <p className="text-xs text-white/45">{tr('Office: {hours}', { hours: org.officeHours })}</p>}
            </address>
          ) : (
            <Link to="/contact" className="inline-flex items-center gap-2 hover:text-white">{t('contact')} <ArrowGlyph /></Link>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className={`${container} flex flex-col gap-3 py-4 text-xs sm:flex-row sm:items-center sm:justify-between`}>
          <p>
            © {new Date().getFullYear()} {org?.name}
            {org?.parentName && org.parentName !== org.name && (
              <>
                {' · '}
                {parentHref ? (
                  <a href={parentHref} target="_blank" rel="noreferrer" className="hover:text-white">{tr('Part of {church}', { church: org.parentName })}</a>
                ) : (
                  <>{tr('Part of {church}', { church: org.parentName })}</>
                )}
              </>
            )}
          </p>
          <PoweredBy />
          <div className="flex items-center justify-between gap-5">
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              <li><Link className="hover:text-white" to="/privacy">{t('privacy')}</Link></li>
              <li><Link className="hover:text-white" to="/giving">{t('giveNow')}</Link></li>
              <li><Link className="hover:text-white" to="/manage">{tr('Staff sign in')}</Link></li>
            </ul>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-white transition hover:border-white hover:bg-white hover:text-ink-950"
              aria-label={tr('Back to top')}
            >
              <ArrowGlyph className="h-3.5 w-3.5 -rotate-90" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  return (
    <HeroProvider>
      <PublicShell />
    </HeroProvider>
  );
}

function PublicShell() {
  const heroIsDark = useHeroIsDark();
  const { t } = useI18n();
  const { pathname } = useLocation();
  // The main pages are counted here; a sermon, event or article counts itself.
  const page = pathname.split('/').filter(Boolean);
  useSeen('Page', page.length > 1 ? null : MAIN_PAGES.includes(page[0] ?? 'home') ? page[0] ?? 'home' : null);
  // Block body: in current browsers scrollTo returns a Promise, which React would treat as a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  // Once the first page has loaded, quietly fetch the main pages' data so moving around the site is instant.
  useEffect(() => {
    const run = () => Object.values(PAGE_DATA).forEach((path) => prefetch(path));
    const ric = (window as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const timer = window.setTimeout(() => (ric ? ric(run, { timeout: 4000 }) : run()), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        {t('skipToContent')}
      </a>
      <Header />
      {/* The header floats over the page; pages without a dark hero start below it. */}
      <main id="main" className={`flex-1 ${heroIsDark ? '' : 'pt-24 sm:pt-28'}`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
