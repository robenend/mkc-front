/**
 * What the lessons need from Telegram. The signed sign-in data and the colours are in the address Telegram opens,
 * so they work without Telegram's own script; that script adds the back button, vibration and phone sharing.
 */
interface WebApp {
  initData: string;
  ready(): void;
  expand(): void;
  openLink(url: string): void;
  isVersionAtLeast(v: string): boolean;
  requestContact?(done: (shared: boolean) => void): void;
  setHeaderColor?(color: string): void;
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

/** Dark or light, as the person's Telegram is. */
export function applyTheme() {
  let dark = matchMedia('(prefers-color-scheme: dark)').matches;
  try {
    const bg: string | undefined = JSON.parse(launch.get('tgWebAppThemeParams') ?? '{}').bg_color;
    if (bg && /^#[\da-f]{6}$/i.test(bg)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
      dark = r * 0.299 + g * 0.587 + b * 0.114 < 128;
    }
  } catch {
    // not readable: keep the device's setting
  }
  document.documentElement.classList.toggle('dark', dark);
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
