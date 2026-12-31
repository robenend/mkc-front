import { initData } from './telegram';

const BASE = ((import.meta.env.VITE_PUBLIC_API_URL || import.meta.env.VITE_API_URL || '/api/v1') as string).replace(/\/$/, '');

export type Kind = 'LESSON' | 'QUIZ';
export interface Step { id: string; kind: Kind; title: string; passage: string | null; done: boolean; open: boolean }
export interface Me {
  connected: boolean; groups: string[]; name: string; language: string; church: string;
  classes: { id: string; colour: number; title: string; imageUrl: string | null; closed: boolean; completed: boolean; percent: number; finished: number; total: number; weeks: number; nextId: string | null; steps: Step[] }[];
  stats: { lessons: number; quizzes: number; perfect: number; weeks: number; classes: number };
  open: { id: string; colour: number; title: string; description: string | null; imageUrl: string | null; startsOn: string | null; weeks: number }[];
}
export interface ItemRow extends Step { score: number | null }
export interface ClassView {
  id: string; colour: number; title: string; description: string | null; imageUrl: string | null; passPercent: number; leader: string | null;
  closed: boolean; completed: boolean; percent: number; finished: number; total: number; nextId: string | null;
  weeks: { id: string; title: string; summary: string | null; opensAt: string | null; started: boolean; items: ItemRow[] }[];
}
export interface Item {
  id: string; classId: string; classTitle: string; week: number; colour: number; kind: Kind; title: string; passage: string | null; body: string | null; videoUrl: string | null; fileUrl: string | null;
  /** The reading can be opened inside the lesson. */
  verses?: boolean;
  done: boolean; closed: boolean; bestScore: number | null; attempts: number; passPercent: number;
  questions: { id: string; text: string; options: string[]; answer?: number; explanation?: string | null }[];
}
export interface Verses { parts: { title: string; verses: { n: string; text: string }[] }[]; name: string; notice: string }
export interface QuizResult {
  passed: boolean; score: number; correct: number; total: number;
  questions: { id: string; right: boolean; answer?: number; explanation?: string | null }[];
  class: ClassView;
}

let lang = '';
/** The language the lessons are asked for in. */
export const askIn = (l: string) => { lang = l; };

/* The church's own content, the same as on its website. */
export interface Sermon { id: string; views?: number; slug: string; title: string; preachedOn: string; scripture: string | null; description: string | null; audioUrl: string | null; videoUrl: string | null; imageUrl: string | null; speaker: { name: string } | null }
export interface NewsItem { id: string; views?: number; slug: string; title: string; excerpt: string | null; body?: string | null; imageUrl: string | null; publishAt: string | null; createdAt: string }
export interface ChurchEvent { id: string; views?: number; slug: string; title: string; summary: string | null; description: string | null; startsAt: string; endsAt: string | null; location: string | null; imageUrl: string | null }

export class LearnError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) { super(message); }
}

/** Public website content ("/public/…") or, signed in, the student's own lessons. */
export async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = path.startsWith('/public/') ? await fetch(`${BASE}${path}`) : await fetch(`${BASE}/learn${path}${lang && !path.includes('?') ? `?lang=${lang}` : ''}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'X-Telegram-Init-Data': initData(), 'X-Requested-With': 'church-web', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new LearnError('No connection. Check your internet and try again.', 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json === null) throw new LearnError(res.status >= 500 || !json?.message ? 'Something went wrong. Please try again.' : String(json.message), res.status || 500, json?.code);
  return json as T;
}
