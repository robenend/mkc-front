import { createContext, CSSProperties, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useT } from '../lib/i18n';

/*
 * Building blocks of the public site's design: dark heroes with drifting light, fade-in on scroll,
 * numbered section labels, arrow buttons and photo placeholders. Used by the home page and every
 * other public page so they read as one site.
 */

/* ── Dark hero awareness ──────────────────────────────────────────────────────────────────── */

/**
 * Pages that open with a dark hero tell the layout, so the floating header can sit transparent over it
 * (white text, light logo). Pages without one get a solid header and top padding instead.
 */
const HeroContext = createContext<{ dark: boolean; setDark: (v: boolean) => void }>({ dark: false, setDark: () => {} });

export function HeroProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  return <HeroContext.Provider value={{ dark, setDark }}>{children}</HeroContext.Provider>;
}
/** True while the current page shows a dark hero at the top. */
export const useHeroIsDark = () => useContext(HeroContext).dark;
/** Call from a hero component: marks the page as having a dark top while it is mounted. */
export function useDarkHero() {
  const { setDark } = useContext(HeroContext);
  useEffect(() => {
    setDark(true);
    return () => setDark(false);
  }, [setDark]);
}

/* ── Motion and backgrounds ───────────────────────────────────────────────────────────────── */

/** Fades its children up when scrolled into view. */
export function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' | 'section' | 'article' }) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as never} className={`reveal ${shown ? 'is-in' : ''} ${className}`} style={{ '--delay': `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Drifting blurred lights in the church colours. */
export function Aurora({ tone = 'dark' }: { tone?: 'dark' | 'brand' }) {
  return (
    <div className="absolute inset-0 -z-20 overflow-hidden" aria-hidden>
      <div className={`absolute inset-0 ${tone === 'brand' ? 'bg-gradient-to-br from-brand-700 via-brand-900 to-ink-950' : 'bg-ink-950'}`} />
      <div className="aurora absolute -top-1/4 -left-[10%] h-[42rem] w-[42rem] rounded-full bg-brand-700/50 blur-[120px]" />
      <div className="aurora-slow absolute top-1/3 -right-[15%] h-[38rem] w-[38rem] rounded-full bg-ink-700/70 blur-[110px]" />
      <div className="aurora absolute -bottom-1/3 left-1/3 h-[30rem] w-[30rem] rounded-full bg-gold-500/20 blur-[120px]" />
    </div>
  );
}

/** Fine grid that fades out towards the edges. */
export function GridLines({ className = '' }: { className?: string }) {
  return (
    <div
      className={`absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)] ${className}`}
      aria-hidden
    />
  );
}

/* ── Page hero ────────────────────────────────────────────────────────────────────────────── */

/** "The Good Shepherd" → "The Good " + gradient "Shepherd". */
export function GradientTitle({ text }: { text: string }) {
  const words = text.trim().split(/\s+/);
  if (words.length < 2) return <span className="text-gradient">{text}</span>;
  return (
    <>
      {words.slice(0, -1).join(' ')} <span className="text-gradient">{words[words.length - 1]}</span>
    </>
  );
}

/**
 * Dark page hero: drifting light (or a photo), a label or back link, a large title and subtitle.
 * `overlap` leaves room at the bottom for a panel that rises into it (e.g. the contact details).
 */
export function PageHero({
  title, subtitle, children, overlap = false, eyebrow, back, crumbs, image, imageAlt, size = 'md',
}: {
  title: string; subtitle?: string | null; children?: ReactNode; overlap?: boolean; eyebrow?: string;
  back?: { to: string; label: string }; crumbs?: { to?: string; label: string }[];
  image?: string | null; imageAlt?: string | null; size?: 'md' | 'sm';
}) {
  const { t: tr } = useT();
  useDarkHero();
  return (
    <section className="relative isolate overflow-hidden rounded-b-[2rem] bg-ink-950 text-white sm:rounded-b-[2.5rem]">
      {image ? (
        <>
          <img src={image} alt={imageAlt ?? ''} className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/40" aria-hidden />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950/80 to-transparent" aria-hidden />
        </>
      ) : (
        <>
          <Aurora />
          <GridLines />
        </>
      )}
      <div className={`container-page pt-32 sm:pt-40 ${overlap ? 'pb-32 sm:pb-40' : size === 'sm' ? 'pb-12 sm:pb-16' : 'pb-14 sm:pb-24'}`}>
        <Reveal className="is-in">
          {crumbs ? (
            <nav aria-label={tr('Breadcrumb')}>
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-xs font-medium text-white/55">
                {crumbs.map((c, i) => (
                  <li key={i} className="flex items-center gap-2">
                    {i > 0 && <span className="text-white/25" aria-hidden>/</span>}
                    {c.to ? <Link to={c.to} className="transition hover:text-gold-400">{c.label}</Link> : <span aria-current="page" className="text-white/90">{c.label}</span>}
                  </li>
                ))}
              </ol>
            </nav>
          ) : back ? (
            <Link to={back.to} className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] py-1.5 pr-4 pl-1.5 font-display text-xs font-medium text-white/85 backdrop-blur-md transition hover:border-white/30 hover:text-white">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform group-hover:-translate-x-0.5"><ArrowIcon className="h-3.5 w-3.5 rotate-180" /></span>
              {back.label}
            </Link>
          ) : eyebrow ? (
            <p className="inline-flex items-center gap-2.5 font-display text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">
              <span className="h-px w-8 bg-gold-400/60" aria-hidden />
              {eyebrow}
            </p>
          ) : null}
          <h1 className={`mt-6 max-w-5xl font-display leading-[1.04] font-semibold tracking-[-0.03em] text-balance ${size === 'sm' ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-4xl sm:text-6xl lg:text-7xl'}`}>
            <GradientTitle text={title} />
          </h1>
          {subtitle && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70 sm:text-xl">{subtitle}</p>}
          {children}
        </Reveal>
      </div>
    </section>
  );
}

/* ── Section headings ─────────────────────────────────────────────────────────────────────── */

export function SectionLabel({ n, children, light }: { n?: string; children: ReactNode; light?: boolean }) {
  return (
    <p className={`flex items-center gap-3 font-display text-xs font-semibold tracking-[0.2em] uppercase ${light ? 'text-gold-400' : 'text-brand-700'}`}>
      {n && <span className={light ? 'text-white/40' : 'text-slate-400'}>{n}</span>}
      <span className={`h-px w-10 ${light ? 'bg-white/30' : 'bg-slate-300'}`} aria-hidden />
      {children}
    </p>
  );
}

export function SectionHead({ n, eyebrow, title, to, linkLabel, light, size = 'lg' }: { n?: string; eyebrow?: string; title: string; to?: string; linkLabel?: string; light?: boolean; size?: 'lg' | 'md' }) {
  return (
    <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-6 sm:mb-12">
      <div>
        {eyebrow && <SectionLabel n={n} light={light}>{eyebrow}</SectionLabel>}
        <h2 className={`${eyebrow ? 'mt-5' : ''} font-display font-semibold tracking-[-0.03em] ${size === 'lg' ? 'text-4xl sm:text-5xl lg:text-6xl' : 'text-3xl sm:text-4xl'} ${light ? 'text-white' : 'text-ink-950'}`}>{title}</h2>
      </div>
      {to && <CircleLink to={to} label={linkLabel ?? ''} light={light} />}
    </Reveal>
  );
}

/* ── Buttons ──────────────────────────────────────────────────────────────────────────────── */

/** Text with an outlined round arrow that fills on hover. */
export function CircleLink({ to, label, light }: { to: string; label: string; light?: boolean }) {
  return (
    <Link to={to} className={`group inline-flex items-center gap-3 font-display text-sm font-semibold ${light ? 'text-white' : 'text-ink-950'}`}>
      {label}
      <span className={`flex h-11 w-11 items-center justify-center rounded-full border transition duration-300 group-hover:-rotate-45 ${light ? 'border-white/30 group-hover:border-white group-hover:bg-white group-hover:text-ink-950' : 'border-slate-300 group-hover:border-brand-700 group-hover:bg-brand-700 group-hover:text-white'}`}>
        <ArrowIcon />
      </span>
    </Link>
  );
}

/** Solid pill with a round arrow at the end (the main call to action). */
export function PillButton({ children, tone = 'light', className = '' }: { children: ReactNode; tone?: 'light' | 'dark' | 'brand'; className?: string }) {
  const tones = {
    light: ['bg-white text-ink-950 hover:bg-gold-400', 'bg-brand-700 text-white'],
    dark: ['bg-ink-950 text-white hover:bg-brand-700', 'bg-white text-ink-950'],
    brand: ['bg-brand-700 text-white shadow-lg shadow-brand-700/25 hover:bg-brand-800', 'bg-white/20 text-white'],
  }[tone];
  return (
    <span className={`group inline-flex items-center justify-between gap-3 rounded-full py-2 pr-2 pl-6 font-display text-sm font-semibold transition ${tones[0]} ${className}`}>
      {children}
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform group-hover:-rotate-45 ${tones[1]}`}><ArrowIcon /></span>
    </span>
  );
}

/* ── Placeholders ─────────────────────────────────────────────────────────────────────────── */

const TONES = [
  'from-brand-600 via-brand-800 to-ink-950',
  'from-ink-700 via-ink-900 to-ink-950',
  'from-brand-900 via-ink-900 to-ink-950',
  'from-gold-500 via-brand-800 to-ink-950',
  'from-ink-800 via-brand-900 to-brand-700',
];
/** Stable small number from a string, so the same item always gets the same placeholder tone. */
export const toneIndex = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

/**
 * Stands in for a missing photo: rotating gradients, a dot texture and a large cropped initial (or an outline of
 * a person), so the block reads as deliberate design rather than an image that failed to load.
 * Fills its nearest positioned parent.
 */
export function Placeholder({ index, letter, big, person }: { index?: number; letter: string; big?: boolean; person?: boolean }) {
  const initial = letter.replace(/[^\p{L}]/gu, '').charAt(0).toUpperCase();
  return (
    <div className={`absolute inset-0 bg-gradient-to-br ${TONES[(index ?? toneIndex(letter)) % TONES.length]}`} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.14)_1px,transparent_0)] [background-size:18px_18px] [mask-image:linear-gradient(to_bottom_left,black,transparent_70%)]" />
      <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-white/[0.06]" />
      {!person && <span className={`absolute -right-4 font-display leading-none font-bold text-white/[0.09] transition-transform duration-700 group-hover:-translate-y-3 ${big ? '-bottom-24 text-[20rem]' : '-bottom-14 text-[11rem]'}`}>{initial}</span>}
      {person && <Silhouette />}
    </div>
  );
}

/** Head and shoulders outline for a person without a photo. Fills its nearest positioned parent. */
export function Silhouette() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <circle cx="50" cy="42" r="30" fill="white" opacity="0.05" />
      <g fill="white" opacity="0.28">
        <circle cx="50" cy="42" r="16" />
        <path d="M18 100c0-21 14-34 32-34s32 13 32 34Z" />
      </g>
    </svg>
  );
}

/* ── Icons ────────────────────────────────────────────────────────────────────────────────── */

export const QUOTE = 'M9.3 25.3c-2.4 0-4.3-2-4.3-4.6 0-4.8 3.3-9.2 8.3-11.4l1 1.6c-2.9 1.5-4.6 3.6-5 6.3 2.4 0 4.2 1.8 4.2 4 0 2.3-1.9 4.1-4.2 4.1Zm13.4 0c-2.4 0-4.3-2-4.3-4.6 0-4.8 3.3-9.2 8.3-11.4l1 1.6c-2.9 1.5-4.6 3.6-5 6.3 2.4 0 4.2 1.8 4.2 4 0 2.3-1.9 4.1-4.2 4.1Z';
const svg = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
export function ArrowIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} {...svg} strokeWidth={2.2}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}
export function Star({ className }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" /></svg>;
}
export function PlayIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>;
}
export function ClockIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} {...svg}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
}
export function PinIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} {...svg}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
}
export function PhoneIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} {...svg}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>;
}
export function MailIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} {...svg}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>;
}

/* ── Filters ──────────────────────────────────────────────────────────────────────────────── */

/** Row of pill filters; the active one is filled dark. */
export function FilterPills<V extends string>({ value, onChange, options, label, light }: { value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; label: string; light?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value || 'all'} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`rounded-full px-5 py-2.5 font-display text-sm font-medium transition ${
              light
                ? on ? 'bg-white text-ink-950' : 'bg-white/10 text-white/80 ring-1 ring-white/15 backdrop-blur-md hover:bg-white/20 hover:text-white'
                : on ? 'bg-ink-950 text-white shadow-lg shadow-ink-950/15' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-ink-950 hover:ring-slate-300'
            }`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Sharing and neighbours ───────────────────────────────────────────────────────────────── */

export function ShareButtons({ title, light }: { title: string; light?: boolean }) {
  const { t: tr } = useT();
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };
  const btn = `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium transition ${light ? 'bg-white/10 text-white/85 ring-1 ring-white/10 hover:bg-white hover:text-ink-950' : 'bg-slate-100 text-slate-700 hover:bg-ink-950 hover:text-white'}`;
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={copy} className={btn} aria-live="polite">{copied ? tr('Link copied') : tr('Copy link')}</button>
      <a className={btn} href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">Facebook</a>
      <a className={btn} href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noreferrer">Telegram</a>
      <a className={btn} href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}><MailIcon className="h-3.5 w-3.5" /> {tr('Email')}</a>
    </div>
  );
}


export interface Neighbour { to: string; title: string; image?: string | null }

/** Two cards linking to the previous and next item (newer/older sermon, article, ministry). */
export function NeighbourLinks({ prev, next, prevLabel = 'Previous', nextLabel = 'Next', label = 'More' }: {
  prev?: Neighbour | null; next?: Neighbour | null; prevLabel?: string; nextLabel?: string; label?: string;
}) {
  if (!prev && !next) return null;
  const card = (x: Neighbour, dir: 'prev' | 'next') => (
    <Link to={x.to} className={`group flex items-center gap-4 rounded-[1.5rem] border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-lg hover:shadow-slate-200/70 ${dir === 'next' ? 'flex-row-reverse text-right sm:col-start-2' : ''}`}>
      <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl sm:w-32">
        {x.image ? <img src={x.image} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Placeholder letter={x.title} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-1.5 font-display text-xs font-semibold tracking-[0.15em] text-slate-500 uppercase ${dir === 'next' ? 'justify-end' : ''}`}>
          {dir === 'prev' && <ArrowIcon className="h-3.5 w-3.5 rotate-180 transition group-hover:-translate-x-0.5" />}
          {dir === 'prev' ? prevLabel : nextLabel}
          {dir === 'next' && <ArrowIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />}
        </p>
        <p className="mt-1 line-clamp-2 font-display text-base leading-snug font-semibold tracking-tight text-ink-950 group-hover:text-brand-700 sm:text-lg">{x.title}</p>
      </div>
    </Link>
  );
  return (
    <nav aria-label={label} className="grid gap-4 sm:grid-cols-2">
      {prev && card(prev, 'prev')}
      {next && card(next, 'next')}
    </nav>
  );
}
