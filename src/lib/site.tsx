import { createContext, ReactNode, useContext, useEffect } from 'react';
import { useApi, useLastDefined } from './api';
import { hasSavedLanguage, Lang, LANGUAGES, useI18n } from './i18n';

export interface SiteSettings {
  organization: {
    name: string; shortName?: string | null; denomination?: string | null; tagline?: string | null;
    vision?: string | null; mission?: string | null; beliefs: string[]; history?: string | null; origins?: string | null;
    leadershipStructure?: string | null; address?: string | null; phone?: string | null; email?: string | null;
    altPhone?: string | null; altEmail?: string | null; poBox?: string | null;
    latitude?: number | null; longitude?: number | null; officeHours?: string | null;
    serviceTimes?: ServiceTime[]; parentName?: string; parentUrl?: string;
  };
  homepage: {
    heroTitle?: string | null; heroSubtitle?: string | null; heroImageUrl?: string | null; heroImageAlt?: string | null;
    historySummary?: string | null; presidentName?: string | null; presidentTitle?: string | null;
    presidentPhotoUrl?: string | null; presidentMessage?: string | null; givingCallToAction?: string | null;
    heroVerse?: string | null; heroVerseRef?: string | null; aboutImageUrl?: string | null; presidentVideoUrl?: string | null;
    stats?: { value: string; label: string }[];
  };
  navigation: { extraLinks: { label: string; href: string }[] };
  footer: { text?: string | null; columns?: { title: string; links: SiteLink[] }[] };
  social: { links?: SocialLink[] };
  privacy: { policy?: string | null; lastUpdated?: string | null };
  giving: { instructions?: string | null; defaultCurrency: string };
  localization?: { defaultLanguage: Lang; languages: Lang[] };
  theme: { primaryColor?: string; secondaryColor?: string; logoUrl?: string | null; logoLightUrl?: string | null };
}

export interface SiteLink { label: string; href: string }
export interface ServiceTime { day: string; time: string; label?: string }
export const SOCIAL_PLATFORMS = ['facebook', 'youtube', 'telegram', 'instagram', 'tiktok', 'x', 'whatsapp', 'linkedin', 'spotify', 'website'] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
export interface SocialLink { platform: SocialPlatform; href: string; label?: string | null }

/** Logos shipped with the site, used until a logo is uploaded under Settings → Brand. */
export const DEFAULT_LOGO = '/brand/mkc-logo.png';
export const DEFAULT_LOGO_LIGHT = '/brand/mkc-logo-light.png';

const SiteContext = createContext<{ settings?: SiteSettings; loading: boolean; error?: Error; reload?: () => void }>({ loading: true });

export function SiteProvider({ children }: { children: ReactNode }) {
  const { data: fresh, loading, error, reload } = useApi<{ settings: SiteSettings }>('/public/site');
  const data = useLastDefined(fresh); // keep the logo and menu while another language loads
  const { lang, setLang } = useI18n();
  const loc = data?.settings.localization;
  // Start in the church's default language, and leave a language the church no longer offers.
  useEffect(() => {
    if (!loc) return;
    if (!loc.languages.includes(lang) || (!hasSavedLanguage() && lang !== loc.defaultLanguage)) setLang(loc.defaultLanguage);
  }, [loc, lang, setLang]);
  const primary = data?.settings.theme?.primaryColor;
  const secondary = data?.settings.theme?.secondaryColor;
  useEffect(() => {
    if (!primary) return;
    const root = document.documentElement.style;
    root.setProperty('--color-brand-700', primary);
    root.setProperty('--color-brand-800', `color-mix(in oklab, ${primary} 80%, black)`);
    root.setProperty('--color-brand-900', `color-mix(in oklab, ${primary} 58%, black)`);
    root.setProperty('--color-brand-600', `color-mix(in oklab, ${primary} 85%, white)`);
    root.setProperty('--color-brand-50', `color-mix(in oklab, ${primary} 6%, white)`);
    root.setProperty('--color-brand-100', `color-mix(in oklab, ${primary} 14%, white)`);
  }, [primary]);
  useEffect(() => {
    if (!secondary) return;
    const root = document.documentElement.style;
    root.setProperty('--color-ink-900', secondary);
    root.setProperty('--color-ink-950', `color-mix(in oklab, ${secondary} 70%, black)`);
    root.setProperty('--color-ink-800', `color-mix(in oklab, ${secondary} 88%, white)`);
    root.setProperty('--color-ink-700', `color-mix(in oklab, ${secondary} 75%, white)`);
  }, [secondary]);
  return <SiteContext.Provider value={{ settings: data?.settings, loading: loading && !data, error, reload }}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
export const useOrgName = () => useSite().settings?.organization.name || 'Church';

/** The interface languages this church offers, in display order. */
export function useLanguages() {
  const { settings } = useSite();
  const offered = settings?.localization?.languages;
  return offered ? LANGUAGES.filter((l) => offered.includes(l.code)) : LANGUAGES;
}
