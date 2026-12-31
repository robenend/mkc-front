/**
 * What the lessons need from Telegram. The signed sign-in data and the colours are in the address Telegram opens,
 * so they work without Telegram's own script; that script adds the back button, vibration and phone sharing.
 */
interface WebApp {
  initData: string;
  platform: string;
  ready(): void;
  expand(): void;
  openLink(url: string): void;
  isVersionAtLeast(v: string): boolean;
  requestContact?(done: (shared: boolean) => void): void;
  requestFullscreen?(): void;
  disableVerticalSwipes?(): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  setBottomBarColor?(color: string): void;
  BackButton?: { show(): void; hide(): void; onClick(f: () => void): void; offClick(f: () => void): void };
  HapticFeedback?: { notificationOccurred(type: 'success' | 'error'): void; selectionChanged(): void };
}
export const webApp = (): WebApp | undefined => (window as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;
/** Features added after the first version throw a warning or do nothing in older apps. */
export const supports = (version: string) => !!webApp()?.isVersionAtLeast?.(version);

const launch = new URLSearchParams(location.hash.slice(1));
const KEY = 'learn-init';

function readInitData(): string {
  const given = launch.get('tgWebAppData') ?? '';
  try {
    if (given) sessionStorage.setItem(KEY, given);
    return given || sessionStorage.getItem(KEY) || '';
  } catch {
    return given;
  }
}
const saved = readInitData();
export const initData = () => saved || webApp()?.initData || '';

export type Theme = 'dark' | 'light';
const THEME_KEY = 'learn-theme';
/** The app is dark, like the church's website, unless the person chose light on their own page. */
export const savedTheme = (): Theme => { try { return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };
export function applyTheme(theme = savedTheme(), save = false) {
  if (save) try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage blocked */ }
  document.documentElement.classList.toggle('dark', theme === 'dark');
  const color = getComputedStyle(document.documentElement).getPropertyValue('--page').trim();
  // Telegram's own bars take the colour of the page.
  if (supports('6.1')) { webApp()?.setHeaderColor?.(color); webApp()?.setBackgroundColor?.(color); }
  if (supports('7.10')) webApp()?.setBottomBarColor?.(color);
}

/** On phones the app fills the whole screen, and scrolling never closes it by accident. */
export function openFully(app: WebApp) {
  app.ready();
  app.expand();
  try {
    if (supports('7.7')) app.disableVerticalSwipes?.();
    if (supports('8.0') && ['android', 'ios'].includes(app.platform)) app.requestFullscreen?.();
  } catch { /* not possible here: it stays as opened */ }
}

/** Their Telegram picture, when they let apps see it. */
export function photo(): string | null {
  try { const url = JSON.parse(new URLSearchParams(initData()).get('user') ?? '{}').photo_url; return /^https:\/\//.test(url) ? url : null; } catch { return null; }
}

/** Runs once Telegram's script is there; gives up after a while. */
export function whenReady(run: (app: WebApp) => void) {
  let tries = 0;
  const check = () => {
    const app = webApp();
    if (app) run(app);
    else if (++tries < 100) setTimeout(check, 100);
  };
  check();
}

export const buzz = (type: 'success' | 'error') => { if (supports('6.1')) webApp()?.HapticFeedback?.notificationOccurred(type); };

export const tick = () => { if (supports('6.1')) webApp()?.HapticFeedback?.selectionChanged(); };

export function openOutside(url: string) {
  const app = webApp();
  if (app?.initData) app.openLink(url);
  else window.open(url, '_blank', 'noopener');
}
