import { useEffect } from 'react';

/**
 * Counts visits, for the church to see what reaches people. Sends the page or item, the language, and a random
 * number kept in this browser: no name, account or device details. Used by the website and the Telegram app.
 */
export type SeenEntity = 'Page' | 'Sermon' | 'NewsPost' | 'Event' | 'Ministry' | 'Campaign';
type Kind = 'view' | 'play' | 'read';

const BASE = ((import.meta.env.VITE_PUBLIC_API_URL || import.meta.env.VITE_API_URL || '/api/v1') as string).replace(/\/$/, '');
const VISITOR = 'visitor';
const STAFF = 'staff-browser';

/** Staff who are signed in are not counted, so checking a page does not raise its numbers. */
export function markStaff(on: boolean) {
  try { if (on) localStorage.setItem(STAFF, '1'); else localStorage.removeItem(STAFF); } catch { /* storage blocked */ }
}

let visitor: string | null = null;
function visitorId(): string {
  if (visitor) return visitor;
  const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    visitor = localStorage.getItem(VISITOR) || fresh;
    localStorage.setItem(VISITOR, visitor);
  } catch { visitor = fresh; }
  return visitor;
}

export function seen(entity: SeenEntity, id: string, kind: Kind = 'view', app = false) {
  try { if (localStorage.getItem(STAFF)) return; } catch { /* storage blocked: count it */ }
  const lang = document.documentElement.lang;
  void fetch(`${BASE}/public/seen`, {
    method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'church-web' },
    body: JSON.stringify({ entity, id, kind, app, visitor: visitorId(), lang: ['en', 'am', 'om'].includes(lang) ? lang : undefined }),
  }).catch(() => undefined);
}

/** Counts a view after two seconds on screen, and "read" after thirty. Time in a hidden tab does not count. */
export function useSeen(entity: SeenEntity, id: string | null | undefined, app = false) {
  useEffect(() => {
    if (!id) return;
    let seconds = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      seconds++;
      if (seconds === 2) seen(entity, id, 'view', app);
      if (seconds === 30) { seen(entity, id, 'read', app); clearInterval(timer); }
    }, 1000);
    return () => clearInterval(timer);
  }, [entity, id, app]);
}
