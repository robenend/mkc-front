import { call, LearnError, Verses } from './api';
import { Lang } from './text';

/* One Bible reading in several languages. */

export type Verse = Verses['parts'][number]['verses'][number];
/** In the order of the buttons, each by its own short name. */
export const BIBLES: { code: Lang; name: string }[] = [{ code: 'am', name: 'አማርኛ' }, { code: 'om', name: 'Oromoo' }, { code: 'en', name: 'English' }];
export type Texts = Partial<Record<Lang, Verses>>;

/** The reading in every language a leader has approved. */
export async function allTexts(path: string): Promise<Texts> {
  let none: unknown;
  const got = await Promise.all(BIBLES.map(async ({ code }) => {
    try { return [[code, await call<Verses>(`${path}?lang=${code}`)]] as const; } catch (e) {
      // Not found means not approved. Anything else, such as no connection, is a real problem.
      if (!(e instanceof LearnError) || e.status !== 404) throw e;
      none = e;
      return [];
    }
  }));
  const texts: Texts = Object.fromEntries(got.flat());
  if (!Object.keys(texts).length) throw none;
  return texts;
}

/**
 * Two translations of the same verses, set side by side. One may join verses the other keeps apart ("16–17" beside
 * "16" and "17"), so verses that share a number stay in one group.
 */
export function matched(first: Verse[], second: Verse[]): { first: Verse[]; second: Verse[] }[] {
  const all = [...first.map((v) => ({ v, side: 'first' as const })), ...second.map((v) => ({ v, side: 'second' as const }))].map((x) => {
    const [from, to = from] = x.v.n.split('–').map(Number);
    return { ...x, from, to };
  }).sort((a, b) => a.from - b.from);
  const groups: { first: Verse[]; second: Verse[]; to: number }[] = [];
  for (const x of all) {
    let group = groups.at(-1);
    if (!group || x.from > group.to) groups.push(group = { first: [], second: [], to: x.to });
    group[x.side].push(x.v);
    group.to = Math.max(group.to, x.to);
  }
  return groups;
}

const KEY = 'learn-compare';
/** The language last compared with, or null when comparing was off. */
export const savedCompare = (): Lang | null => { try { const l = localStorage.getItem(KEY); return BIBLES.find((b) => b.code === l)?.code ?? null; } catch { return null; } };
export const saveCompare = (l: Lang | null) => { try { if (l) localStorage.setItem(KEY, l); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } };
