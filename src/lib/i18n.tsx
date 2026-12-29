import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Interface strings in English, Amharic and Afaan Oromoo. Content is written and translated by staff
 * (pages/manage/Translations.tsx). The Amharic and Afaan Oromoo strings should be reviewed by a native speaker before launch.
 */
const STRINGS = {
  en: {
    home: 'Home', about: 'About', leadership: 'Leadership', ministries: 'Ministries', sermons: 'Sermons', events: 'Events',
    news: 'News', branches: 'Branches', giving: 'Give', contact: 'Contact', prayer: 'Prayer request', join: 'Membership & baptism', privacy: 'Privacy',
    search: 'Search', menu: 'Menu', close: 'Close', skipToContent: 'Skip to content', readMore: 'Read more',
    viewAll: 'View all', upcomingEvents: 'Upcoming events', recentSermons: 'Recent sermons', latestNews: 'Latest news',
    ourMinistries: 'Our ministries', planVisit: 'Plan your visit', visitUs: 'Visit us', giveNow: 'Give now', listen: 'Listen', watch: 'Watch',
    serviceTimes: 'Service times', noResults: 'Nothing found', loading: 'Loading…', errorTitle: 'Something went wrong',
    tryAgain: 'Try again', language: 'Language',
    aboutUs: 'About us', ourStory: 'Our story', learnMore: 'Learn more', welcome: 'Welcome', messageFrom: 'A message from our pastor',
    getInTouch: 'Get in touch', contactHeading: 'Don’t hesitate to contact us', contactText: 'We’d love to hear from you — whether you have a question, need prayer or want to get involved.',
    supportMission: 'Support our mission', ourCampaigns: 'Our campaigns', callUs: 'Call us', emailUs: 'Email us', findUs: 'Find us',
    watchSermons: 'Watch sermons', ministriesCount: 'Ministries', sermonsCount: 'Sermons', eventsCount: 'Upcoming events', staffCount: 'Leaders & staff',
    nextService: 'Next service', startsIn: 'Starts in', happeningNow: 'Happening now', comeAsYouAre: 'Come as you are', latestMessage: 'Latest message', daysShort: 'days', hoursShort: 'hrs', minutesShort: 'min', secondsShort: 'sec', everyoneWelcome: 'Everyone is welcome',
  },
  am: {
    home: 'ዋና ገጽ', about: 'ስለ እኛ', leadership: 'አመራር', ministries: 'አገልግሎቶች', sermons: 'ስብከቶች', events: 'ዝግጅቶች',
    news: 'ዜና', branches: 'ቅርንጫፎች', giving: 'ስጦታ', contact: 'ያግኙን', prayer: 'የጸሎት ጥያቄ', join: 'አባልነት እና ጥምቀት', privacy: 'ግላዊነት',
    search: 'ፈልግ', menu: 'ማውጫ', close: 'ዝጋ', skipToContent: 'ወደ ይዘቱ ይዝለሉ', readMore: 'ተጨማሪ ያንብቡ',
    viewAll: 'ሁሉንም ይመልከቱ', upcomingEvents: 'መጪ ዝግጅቶች', recentSermons: 'የቅርብ ጊዜ ስብከቶች', latestNews: 'የቅርብ ጊዜ ዜናዎች',
    ourMinistries: 'አገልግሎቶቻችን', planVisit: 'ጉብኝትዎን ያቅዱ', visitUs: 'ይጎብኙን', giveNow: 'አሁን ይስጡ', listen: 'ያዳምጡ', watch: 'ይመልከቱ',
    serviceTimes: 'የአምልኮ ሰዓቶች', noResults: 'ምንም አልተገኘም', loading: 'በመጫን ላይ…', errorTitle: 'ችግር ተፈጥሯል',
    tryAgain: 'እንደገና ይሞክሩ', language: 'ቋንቋ',
    aboutUs: 'ስለ እኛ', ourStory: 'ታሪካችን', learnMore: 'ተጨማሪ ይወቁ', welcome: 'እንኳን ደህና መጡ', messageFrom: 'ከፓስተራችን የተላለፈ መልእክት',
    getInTouch: 'ያግኙን', contactHeading: 'እኛን ለማግኘት አያመንቱ', contactText: 'ጥያቄ ቢኖርዎት፣ ጸሎት ቢፈልጉ ወይም መሳተፍ ቢፈልጉ ከእርስዎ መስማት እንወዳለን።',
    supportMission: 'ተልዕኳችንን ይደግፉ', ourCampaigns: 'ዘመቻዎቻችን', callUs: 'ይደውሉልን', emailUs: 'ኢሜይል ይላኩልን', findUs: 'አድራሻችን',
    watchSermons: 'ስብከቶችን ይመልከቱ', ministriesCount: 'አገልግሎቶች', sermonsCount: 'ስብከቶች', eventsCount: 'መጪ ዝግጅቶች', staffCount: 'መሪዎችና ሠራተኞች',
    nextService: 'ቀጣይ አምልኮ', startsIn: 'የሚጀምረው በ', happeningNow: 'አሁን እየተካሄደ ነው', comeAsYouAre: 'እንዳላችሁ ኑ', latestMessage: 'የቅርብ ጊዜ መልእክት', daysShort: 'ቀን', hoursShort: 'ሰዓት', minutesShort: 'ደቂቃ', secondsShort: 'ሰከንድ', everyoneWelcome: 'ሁሉም እንኳን ደህና መጣ',
  },
  om: {
    home: 'Fuula Jalqabaa', about: 'Waa’ee Keenya', leadership: 'Hoggansa', ministries: 'Tajaajiloota', sermons: 'Lallaba', events: 'Taateewwan',
    news: 'Oduu', branches: 'Dameewwan', giving: 'Kenna', contact: 'Nu Qunnamaa', prayer: 'Gaaffii Kadhannaa', join: 'Miseensummaa fi cuuphaa', privacy: 'Iccitii',
    search: 'Barbaadi', menu: 'Baafata', close: 'Cufi', skipToContent: 'Gara qabiyyeetti darbi', readMore: 'Dabalata dubbisi',
    viewAll: 'Hunda ilaali', upcomingEvents: 'Taateewwan dhufan', recentSermons: 'Lallaba dhiyoo', latestNews: 'Oduu haaraa',
    ourMinistries: 'Tajaajiloota keenya', planVisit: 'Daawwannaa kee qopheessi', visitUs: 'Nu daawwadhaa', giveNow: 'Amma kenni', listen: 'Dhaggeeffadhu', watch: 'Ilaali',
    serviceTimes: 'Sa’aatii waaqeffannaa', noResults: 'Homtuu hin argamne', loading: 'Fe’amaa jira…', errorTitle: 'Rakkoon uumameera',
    tryAgain: 'Irra deebi’ii yaali', language: 'Afaan',
    aboutUs: 'Waa’ee keenya', ourStory: 'Seenaa keenya', learnMore: 'Dabalata baradhu', welcome: 'Baga nagaan dhuftan', messageFrom: 'Ergaa paastara keenyaa',
    getInTouch: 'Nu qunnamaa', contactHeading: 'Nu qunnamuuf hin shakkinaa', contactText: 'Gaaffii yoo qabaattan, kadhannaa yoo barbaaddan ykn hirmaachuu yoo feetan, isin dhagahuu ni jaallanna.',
    supportMission: 'Ergama keenya deeggaraa', ourCampaigns: 'Duulawwan keenya', callUs: 'Nuuf bilbilaa', emailUs: 'Imeelii nuuf ergaa', findUs: 'Teessoo keenya',
    watchSermons: 'Lallaba ilaali', ministriesCount: 'Tajaajiloota', sermonsCount: 'Lallaba', eventsCount: 'Taateewwan dhufan', staffCount: 'Hoggantootaa fi hojjettoota',
    nextService: 'Waaqeffannaa itti aanu', startsIn: 'Kan jalqabu', happeningNow: 'Amma geggeeffamaa jira', comeAsYouAre: 'Akkuma jirtanitti kottaa', latestMessage: 'Ergaa haaraa', daysShort: 'guyyaa', hoursShort: 'sa’a', minutesShort: 'daq', secondsShort: 'sek', everyoneWelcome: 'Namni hundi baga nagaan dhufe',
  },
} as const;

export type Lang = keyof typeof STRINGS;

function readSaved(): Lang | null {
  try {
    const saved = localStorage.getItem('lang');
    return saved && saved in STRINGS ? (saved as Lang) : null;
  } catch {
    return null;
  }
}
export const hasSavedLanguage = () => readSaved() !== null;
export const LANGUAGES: { code: Lang; short: string; name: string; hint?: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'am', short: 'አማ', name: 'አማርኛ', hint: 'Amharic' },
  { code: 'om', short: 'OR', name: 'Afaan Oromoo', hint: 'Oromo' },
];
export type StringKey = keyof (typeof STRINGS)['en'];

const I18nContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: StringKey) => string }>({
  lang: 'en',
  setLang: () => {},
  t: (k) => STRINGS.en[k],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = readSaved();
    return saved ?? 'en';
  });
  currentLang = lang;
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Only a choice the person made is remembered; the church default is applied on each visit until then.
  const setLang = useCallback((l: Lang) => {
    try { localStorage.setItem('lang', l); } catch { /* private mode */ }
    setLangState(l);
  }, []);
  const t = (k: StringKey) => STRINGS[lang][k] ?? STRINGS.en[k];
  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);

/* ------------------------------------------------------------------------------------------------
 * Management-area translations.
 *
 * Text is written in English in the code and looked up in the dictionaries under src/locales/*.ts,
 * so a missing translation simply shows the English. Each file covers one area and exports
 * `{ am: {...}, om: {...} } satisfies LocaleModule`, keyed by the exact English text. Placeholders
 * use braces: t('{n} students', { n: 3 }). Every file in src/locales is picked up automatically.
 * ---------------------------------------------------------------------------------------------- */

export type Translations = Record<string, string>;
export interface LocaleModule { am: Translations; om: Translations }

const MODULES = import.meta.glob<{ default: LocaleModule }>('../locales/*.ts', { eager: true });
const MESSAGES: Record<Exclude<Lang, 'en'>, Translations> = { am: {}, om: {} };
for (const m of Object.values(MODULES)) {
  Object.assign(MESSAGES.am, m.default.am);
  Object.assign(MESSAGES.om, m.default.om);
}

/** BCP 47 locale for dates and numbers in each interface language. */
export const LOCALES: Record<Lang, string> = { en: 'en-GB', am: 'am-ET', om: 'om-ET' };

export type TVars = Record<string, string | number | null | undefined>;
export type TFn = (text: string, vars?: TVars) => string;

function interpolate(text: string, vars?: TVars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k] ?? '') : m));
}

function lookup(lang: Lang, text: string, vars?: TVars) {
  const s = lang === 'en' ? text : (MESSAGES[lang][text] ?? text);
  return interpolate(s, vars);
}

let currentLang: Lang = 'en';
/** The interface language, outside React rendering. */
export const getLang = () => currentLang;

/**
 * Translate outside React rendering, e.g. in a toast fired from an event handler.
 * During rendering use the useT() hook instead, so the page updates when the language changes.
 */
export const translate: TFn = (text, vars) => lookup(currentLang, text, vars);

/** The translate function, language and date/number locale for the current interface language. */
export function useT() {
  const { lang, setLang } = useI18n();
  return useMemo(() => {
    const t: TFn = (text, vars) => lookup(lang, text, vars);
    return { t, lang, setLang, locale: LOCALES[lang] };
  }, [lang, setLang]);
}
