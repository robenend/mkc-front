import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router';
import { askIn, call, LearnError, Me } from './api';
import { useSeen } from '../lib/reach';
import { PageBones } from './bones';
import { EventsPage, NewsHead, NewsList, NewsPage, SermonPage, SermonsPage } from './church';
import { ClassPage } from './classpage';
import { Connect } from './connect';
import { ClassesPage, Home } from './home';
import { errorText, Icon, LANG_KEY, LangContext, layers, Problem, savedLang, useText } from './kit';
import { ItemPage } from './lesson';
import { MePage } from './mepage';
import { initData, supports, tick, webApp, whenReady } from './telegram';
import { Lang, LANGS, translator } from './text';

/** The pages reached from the bottom menu; anything deeper has a back button. */
const TABS = ['', 'sermons', 'classes', 'news', 'me'];
/** Pages that are not a class, so "/learn/news/<slug>" is not taken for a lesson. */
const CHURCH = ['sermons', 'news', 'events'];

/**
 * Loads who is using the app, then shows the page for the address: /learn, /learn/sermons, /learn/events, /learn/me,
 * /learn/<class> and /learn/<class>/<lesson>.
 */
export function App() {
  const [lang, setLangState] = useState<Lang>(() => savedLang() ?? 'en');
  const [me, setMe] = useState<Me>();
  const [error, setError] = useState<LearnError>();
  const [signedIn, setSignedIn] = useState(() => !!initData());
  const [nativeBack, setNativeBack] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const t = translator(lang);
  askIn(savedLang() !== null || me ? lang : '');

  const parts = pathname.split('/').filter(Boolean).slice(1);
  const tab = parts.length < 2 && TABS.includes(parts[0] ?? '');
  const up = `/learn${parts.length > 1 ? `/${parts[0]}` : ''}`;
  /** Lessons and quizzes have their own buttons at the bottom. */
  const menu = parts.length < 2 || CHURCH.includes(parts[0]);

  const load = useCallback(async () => {
    setError(undefined);
    try { setMe(await call<Me>('/me')); } catch (e) { setError(e as LearnError); }
  }, []);
  useEffect(() => { if (!signedIn) whenReady(() => setSignedIn(!!initData())); }, [signedIn]);
  useEffect(() => whenReady(() => setNativeBack(supports('6.1') && !!webApp()?.initData)), []);
  // Loaded first on any page (it decides the language), and again on the menu's pages to show new progress.
  const known = !!me;
  useSeen('Page', known ? 'app' : null, true);
  useEffect(() => { if (signedIn && (tab || !known)) void load(); }, [signedIn, tab, known, lang, load]);
  // The language the church has on record for them, until they choose one here.
  useEffect(() => { if (me && !savedLang() && LANGS.some((l) => l.code === me.language)) setLangState(me.language as Lang); }, [me]);
  useEffect(() => { document.documentElement.lang = lang; document.title = t('My classes'); });
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const setLang = (l: Lang) => {
    try { localStorage.setItem(LANG_KEY, l); } catch { /* storage blocked */ }
    setLangState(l);
  };
  const back = useCallback(() => { const top = layers.at(-1); if (top) top(); else void navigate(up); }, [navigate, up]);
  // Telegram's own back button (and Android's) goes back inside the app.
  useEffect(() => {
    let button: NonNullable<ReturnType<typeof webApp>>['BackButton'];
    let live = true;
    whenReady(() => {
      if (!live || !supports('6.1')) return;
      button = webApp()?.BackButton;
      if (pathname.replace(/\/$/, '') === '/learn') button?.hide();
      else { button?.show(); button?.onClick(back); }
    });
    return () => { live = false; button?.offClick(back); };
  }, [pathname, back]);

  const loading = signedIn && !me && !error;
  const bar = (!!me || loading) && menu;
  let body: ReactNode;
  if (!signedIn || error?.status === 401) {
    body = <section className="my-auto space-y-3 text-center"><h1 className="text-lg font-bold">{t('Open this in Telegram')}</h1><p className="text-soft">{t('Go to the church bot and send /learn, then press the button.')}</p></section>;
  } else if (error?.code === 'NOT_CONNECTED') body = <Connect onConnected={(m) => { setError(undefined); setMe(m); }} />;
  else if (!me) body = error ? <Problem error={errorText(error, t)} onRetry={() => void load()} /> : <PageBones parts={parts} onBack={back} newsHead={<NewsHead />} />;
  else {
    body = (
      <Routes>
        <Route path="/learn" element={<Home me={me} lang={lang} setLang={setLang} onConnected={setMe} />} />
        <Route path="/learn/classes" element={<ClassesPage me={me} />} />
        <Route path="/learn/sermons" element={<SermonsPage />} />
        <Route path="/learn/sermons/:slug" element={<SermonPage onBack={back} />} />
        <Route path="/learn/news" element={<NewsList />} />
        <Route path="/learn/news/:slug" element={<NewsPage onBack={back} />} />
        <Route path="/learn/events" element={<EventsPage onBack={back} />} />
        <Route path="/learn/me" element={<MePage me={me} lang={lang} setLang={setLang} onConnected={setMe} />} />
        <Route path="/learn/:classId" element={<ClassRoute me={me} onBack={back} />} />
        <Route path="/learn/:classId/:itemId" element={<ItemRoute me={me} onBack={back} />} />
        <Route path="*" element={<Navigate to="/learn" replace />} />
      </Routes>
    );
  }
  return (
    <LangContext.Provider value={{ lang, t, nativeBack }}>
      <div aria-hidden className="top-strip" />
      <main key={pathname} className={`page mx-auto flex min-h-screen w-full max-w-xl flex-col gap-4.5 overflow-x-clip px-4 ${bar ? 'pb-32' : ''}`}>{body}{!bar && <div className="h-1 shrink-0" />}</main>
      {bar && <Menu me={me} at={tab ? parts[0] ?? '' : CHURCH.includes(parts[0]) ? (parts[0] === 'events' ? 'news' : parts[0]) : 'classes'} />}
    </LangContext.Provider>
  );
}

/** The menu at the bottom. Classes are in the middle, and open at once for someone who has only one. */
function Menu({ me, at }: { me?: Me; at: string }) {
  const { t } = useText();
  const only = me?.classes.length === 1 && !me.open.length ? me.classes[0].id : 'classes';
  const items = [
    { key: '', to: '/learn', icon: 'home', label: t('Home') }, { key: 'sermons', to: '/learn/sermons', icon: 'mic', label: t('Sermons') },
    { key: 'classes', to: `/learn/${only}`, icon: 'open', label: t('Learn') },
    { key: 'news', to: '/learn/news', icon: 'news', label: t('News') }, { key: 'me', to: '/learn/me', icon: 'user', label: t('Me') },
  ] as const;
  return (
    <nav aria-label={t('Menu')} className="menu fixed inset-x-3 z-20 mx-auto flex max-w-lg items-end justify-between rounded-3xl border border-line px-1.5 pt-1.5 pb-2">
      {items.map((i) => {
        const on = i.key === at;
        const middle = i.key === 'classes';
        return (
          <Link key={i.key} to={i.to} onClick={tick} aria-current={on ? 'page' : undefined} className={`press flex min-w-0 flex-1 flex-col items-center gap-0.5 text-[0.6875rem] font-semibold ${on ? 'text-accent' : 'text-soft'}`}>
            <span className={middle ? '-mt-6 flex h-13 w-13 items-center justify-center rounded-[1.0625rem] bg-brand text-white ring-4 ring-page' : `flex h-7 w-11 items-center justify-center rounded-full ${on ? 'bg-tint text-accent' : ''}`}><Icon name={i.icon} size={middle ? 23 : 20} /></span>
            <span className="max-w-full truncate">{i.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ClassRoute({ me, onBack }: { me: Me; onBack: () => void }) {
  const { classId = '' } = useParams();
  const navigate = useNavigate();
  return <ClassPage id={classId} known={me.classes.find((c) => c.id === classId)} onBack={onBack} onItem={(id) => void navigate(`/learn/${classId}/${id}`)} />;
}

function ItemRoute({ me, onBack }: { me: Me; onBack: () => void }) {
  const { classId = '', itemId = '' } = useParams();
  const navigate = useNavigate();
  // The next lesson takes this one's place, so going back always leads to the class.
  return <ItemPage id={itemId} known={me.classes.find((c) => c.id === classId)} onBack={onBack} onItem={(id) => void navigate(`/learn/${classId}/${id}`, { replace: true })} />;
}
