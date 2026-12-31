import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { FormAlert, Spinner, SubmitButton, useAction, useSubmit, useToast } from '../../components/feedback';
import { Select } from '../../components/Select';
import { ErrorState } from '../../components/ui';
import { api, qs, useApi } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { churchLocal } from '../../lib/churchTime';
import { TFn, useT } from '../../lib/i18n';
import { parseVideo } from '../../lib/video';
import { Avatar } from './cells';
import { Badge, BadgeTone, Segmented, TOOLBAR_SELECT } from './Classes';
import { useConfirm } from './confirm';
import { FieldInput } from './fields';
import { EmptyState, PageHeader, StatCard, StatRow, Tabs } from './kit';
import { MIcon } from './ManageLayout';
import { TelegramLinkCard } from './People';
import { LangTab, TranslationTabs } from './Translations';
import { FormSkeleton, TableSkeleton } from './skeletons';
import { VersesTab } from './Verses';

/* ------------------------------------------------------------------ types */

type Status = 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';
type Access = 'INVITED' | 'REGISTER' | 'EVERYONE';
interface Person { id: string; name: string }
interface Row {
  id: string; title: string; status: Status; release: 'WEEKLY' | 'ANYTIME'; startsOn: string | null;
  leader: Person | null; weeks: number; students: number; completed: number;
}
interface Question { id: string; text: string; options: string[]; answer: number; explanation?: string | null }
interface Item { id?: string; key: string; kind: 'LESSON' | 'QUIZ'; title: string; passage: string | null; body: string | null; videoUrl: string | null; fileUrl: string | null; questions: Question[] }
interface Week { id?: string; key: string; title: string; summary: string | null; items: Item[] }
interface Member {
  id: string; personId: string | null; name: string; phone: string | null; telegram: boolean; status: 'ENROLLED' | 'COMPLETED' | 'DROPPED'; lastActiveAt: string | null; percent: number; finished: number; total: number; nextId: string | null;
  progress: { itemId: string; doneAt: string | null; bestScore: number | null; attempts: number }[];
}
interface Detail {
  id: string; title: string; description: string | null; imageUrl: string | null; status: Status; release: 'WEEKLY' | 'ANYTIME'; startsOn: string | null;
  passPercent: number; access: Access; groups: Person[]; shareUrl: string | null; leader: Person | null; leaderId: string | null; outlineAt: string; openWeeks: number; versesToCheck: number;
  weeks: (Omit<Week, 'items' | 'key'> & { id: string; items: (Omit<Item, 'key'> & { id: string })[] })[];
  members: Member[]; canManage: boolean; telegramEnabled: boolean; appReady: boolean; sent?: number; added?: number;
}

const STATUS: Record<Status, { label: string; tone: BadgeTone }> = { DRAFT: { label: 'Draft', tone: 'slate' }, OPEN: { label: 'Open', tone: 'emerald' }, CLOSED: { label: 'Ended', tone: 'sky' }, ARCHIVED: { label: 'Archived', tone: 'slate' } };
const ACCESS: Record<Access, { label: string; text: string }> = {
  INVITED: { label: 'Only people you invite', text: 'You add students one by one, or a whole group.' },
  REGISTER: { label: 'Anyone in the people register', text: 'They can also join by themselves from the bot.' },
  EVERYONE: { label: 'Everyone on Telegram', text: 'Nobody has to be registered. Share the link, and anyone can join. You see their Telegram name.' },
};
const StudyStatus = ({ status }: { status: Status }) => { const { t } = useT(); return <Badge tone={STATUS[status].tone}>{t(STATUS[status].label)}</Badge>; };
const key = () => crypto.randomUUID();
const day = (iso: string, locale: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(locale, { dateStyle: 'medium' });

/* ------------------------------------------------------------------- list */

export function StudyList() {
  const { t, locale } = useT();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const { data, error, loading, reload } = useApi<{ items: Row[]; canCreate: boolean; canManage: boolean }>(`/manage/study${qs({ status })}`);
  const create = data?.canCreate && <Link to="/manage/study/new" className="btn-primary"><MIcon name="plus" size={16} /> {t('New self-paced class')}</Link>;
  return (
    <div className="space-y-6">
      <PageHeader title={t('Self-paced classes')} description={t('Weekly lessons and quizzes that people do by themselves in Telegram, while you follow their progress.')} actions={create} />
      <Segmented label={t('Status')} value={status} onChange={(v) => setParams(v ? { status: v } : {}, { replace: true })}
        options={[{ value: '', label: t('All') }, { value: 'OPEN', label: t('Open') }, { value: 'DRAFT', label: t('Draft') }, { value: 'CLOSED', label: t('Ended') }, { value: 'ARCHIVED', label: t('Archived') }]} />
      {loading && !data ? <TableSkeleton columns={4} /> : error ? <ErrorState error={error} onRetry={reload} /> : !data?.items.length ? (
        <div className="card"><EmptyState icon="courses" title={t('No self-paced classes here')} text={t('Write the weeks and quizzes, add students, then open the class. The bot tells them.')} action={create} /></div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {data.items.map((c) => (
            <li key={c.id}>
              <Link to={`/manage/study/${c.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2 sm:px-5">
                <span className="min-w-0 flex-1 basis-60">
                  <span className="block font-semibold break-words text-ink-900 group-hover:text-brand-700">{c.title}</span>
                  <span className="mt-0.5 block text-sm text-slate-500">
                    {t(c.weeks === 1 ? '{n} week' : '{n} weeks', { n: c.weeks })}{c.startsOn && ` · ${t('Starts {date}', { date: day(c.startsOn, locale) })}`}{c.leader && ` · ${c.leader.name}`}
                  </span>
                </span>
                <span className="text-sm text-slate-600 tabular-nums">{t(c.students === 1 ? '{n} student' : '{n} students', { n: c.students })} · {t('{n} finished', { n: c.completed })}</span>
                <StudyStatus status={c.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- settings */

function SettingsForm({ existing, onSaved }: { existing?: Detail; onSaved: (c: Detail) => void }) {
  const { t } = useT();
  const { me, can } = useAuth();
  const canChooseLeader = existing ? existing.canManage : can('classes', 'delete');
  const { data: leaders } = useApi<Person[]>(canChooseLeader ? '/manage/classes/teachers' : null);
  const [v, setV] = useState({
    title: existing?.title ?? '', description: existing?.description ?? '', imageUrl: existing?.imageUrl ?? '', release: existing?.release ?? 'WEEKLY',
    startsOn: existing?.startsOn?.slice(0, 10) ?? '', passPercent: String(existing?.passPercent ?? 70), access: existing?.access ?? 'INVITED' as Access, leaderId: existing?.leaderId ?? '',
  });
  const { run, pending, error, setError, fieldErrors: errors } = useSubmit();
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV({ ...v, [k]: x });
  const err = (k: string) => errors[k] && <p className="mt-1 text-sm text-red-700">{t(errors[k])}</p>;

  function save(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const { leaderId, ...rest } = v;
      onSaved(await api<Detail>(existing ? `/manage/study/${existing.id}` : '/manage/study', { method: existing ? 'PATCH' : 'POST', json: { ...rest, ...(canChooseLeader ? { leaderId } : {}) } }));
    });
  }

  return (
    <form onSubmit={save} className="card overflow-hidden">
      <div className="space-y-5 p-5 sm:p-6">
        <FormAlert error={error} onDismiss={() => setError(null)} />
        <fieldset disabled={pending} className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-title">{t('Class name')} <span className="text-brand-700" aria-hidden>*</span></label>
            <input id="s-title" className="input" required maxLength={160} value={v.title} onChange={(e) => set('title', e.target.value)} placeholder={t('e.g. The Gospel of Mark in four weeks')} />
            {err('title')}
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-about">{t('What it is about')}</label>
            <textarea id="s-about" className="input min-h-24" value={v.description} onChange={(e) => set('description', e.target.value)} placeholder={t('Students see this before they begin.')} />
            {err('description')}
          </div>
          <div>
            <label className="label" htmlFor="s-release">{t('How weeks open')}</label>
            <Select id="s-release" value={v.release} onChange={(x) => set('release', x as 'WEEKLY')} options={[{ value: 'WEEKLY', label: t('One new week every 7 days') }, { value: 'ANYTIME', label: t('As fast as each student likes') }]} />
            <p className="mt-1 text-xs text-slate-500">{t('Lessons are always done in order, and a quiz must be passed to go on.')}</p>
          </div>
          <div>
            <label className="label" htmlFor="s-start">{t('First day')}</label>
            <input id="s-start" type="date" className="input" value={v.startsOn} onChange={(e) => set('startsOn', e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">{v.release === 'WEEKLY' && !v.startsOn ? t('Without a first day, all weeks are open from the start.') : t('Nothing opens before this day.')}</p>
            {err('startsOn')}
          </div>
          <div>
            <label className="label" htmlFor="s-pass">{t('Score needed to pass a quiz (%)')}</label>
            <input id="s-pass" type="number" min={1} max={100} required className="input" value={v.passPercent} onChange={(e) => set('passPercent', e.target.value)} />
            {err('passPercent')}
          </div>
          <div>
            <label className="label" htmlFor="s-leader">{t('Leader')}</label>
            {canChooseLeader
              ? <Select id="s-leader" value={v.leaderId} onChange={(x) => set('leaderId', x)} options={[{ value: '', label: t('None') }, ...(leaders ?? []).map((x) => ({ value: x.id, label: x.name }))]} />
              : <input id="s-leader" className="input" disabled value={existing?.leader?.name ?? me?.name ?? ''} />}
            {err('leaderId')}
          </div>
          <div className="sm:col-span-2"><FieldInput field={{ name: 'imageUrl', label: 'Picture', type: 'media', accept: 'image' }} value={v.imageUrl} onChange={(x) => set('imageUrl', x ?? '')} error={errors.imageUrl} /></div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-access">{t('Who can take it')}</label>
            <Select id="s-access" value={v.access} onChange={(x) => set('access', x as Access)} options={(Object.keys(ACCESS) as Access[]).map((value) => ({ value, label: t(ACCESS[value].label) }))} />
            <p className="mt-1 text-xs text-slate-500">{t(ACCESS[v.access].text)}</p>
          </div>
        </fieldset>
      </div>
      <div className="flex justify-end border-t border-slate-200 px-5 py-4 sm:px-6">
        <SubmitButton pending={pending} pendingLabel={t('Saving…')} className="btn-primary"><MIcon name="save" size={15} /> {existing ? t('Save settings') : t('Create and write lessons')}</SubmitButton>
      </div>
    </form>
  );
}

export function StudyNew() {
  const { t } = useT();
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader back={{ to: '/manage/study', label: t('Self-paced classes') }} title={t('New self-paced class')} description={t('Start with the basics. Next you write the weeks. Students see nothing until you open the class.')} />
      <SettingsForm onSaved={(c) => navigate(`/manage/study/${c.id}`, { replace: true })} />
    </div>
  );
}

/* ----------------------------------------------------------------- detail */

type Tab = 'lessons' | 'verses' | 'students' | 'settings';

export function StudyPage() {
  const { id } = useParams();
  const { t, locale } = useT();
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const action = useAction();
  const [params, setParams] = useSearchParams();
  const tab = (['lessons', 'verses', 'students', 'settings'].includes(params.get('tab') ?? '') ? params.get('tab') : 'lessons') as Tab;
  const { data: c, error, loading, setData } = useApi<Detail>(`/manage/study/${id}`);
  const [dirty, setDirty] = useState(false);
  const [langTab, setLangTab] = useState<LangTab>('original');
  if (loading && !c) return <FormSkeleton side={false} />;
  if (error || !c) return <ErrorState error={error} />;
  const canEdit = can('classes', 'update');
  const students = c.members.filter((m) => m.status !== 'DROPPED');
  const reachable = students.filter((m) => m.telegram).length;

  async function setStatus(status: Status) {
    if (!c) return;
    if (dirty) { toast.info(t('Save your lessons first.')); return; }
    if (!(await confirm(status === 'OPEN'
      ? { title: t(c.status === 'CLOSED' ? 'Open this class again?' : 'Open this class to students?'), subject: c.title, message: c.status === 'DRAFT' ? t('{n} of {total} students have connected Telegram and will get a message now.', { n: reachable, total: students.length }) : undefined, confirmLabel: t('Open the class'), icon: 'send' }
      : status === 'ARCHIVED' ? { title: t('Archive this class?'), subject: c.title, message: t('Students no longer see it, and it leaves your list. Everything is kept, and you can bring it back from Archived.'), confirmLabel: t('Archive'), icon: 'inbox' }
      : status === 'DRAFT' || c.status === 'ARCHIVED' ? { title: t('Bring this class back?'), subject: c.title, message: t('It returns to your list. Students can’t do new lessons until you open it.'), confirmLabel: t('Bring back'), icon: 'refresh' }
      : { title: t('End this class?'), subject: c.title, message: t('Students can still read what they finished, but can’t do new lessons. Reminders stop. You can open it again.'), confirmLabel: t('End the class'), icon: 'clock' }))) return;
    void action.run('status', async () => {
      const next = await api<Detail>(`/manage/study/${c.id}`, { method: 'PATCH', json: { status } });
      setData(next);
      toast.success(status === 'OPEN' ? (c.status === 'DRAFT' ? t('The class is open. Told {n} on Telegram.', { n: next.sent ?? 0 }) : t('The class is open.')) : status === 'ARCHIVED' ? t('Class archived') : c.status === 'ARCHIVED' ? t('The class is back in your list') : t('The class has ended.'));
    });
  }
  async function remove() {
    if (!c || !(await confirm({ title: t('Delete this class?'), subject: c.title, message: t('Its lessons and the progress of {n} students are deleted. This cannot be undone.', { n: c.members.length }), confirmLabel: t('Delete class'), icon: 'trash', danger: true }))) return;
    void action.run('delete', async () => { await api(`/manage/study/${c.id}`, { method: 'DELETE' }); navigate('/manage/study', { replace: true }); }, t('Class deleted'));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ to: '/manage/study', label: t('Self-paced classes') }}
        title={c.title}
        badges={<StudyStatus status={c.status} />}
        description={[c.leader?.name, c.startsOn && t('Starts {date}', { date: day(c.startsOn, locale) })].filter(Boolean).join(' · ') || undefined}
        actions={canEdit && (c.status === 'OPEN'
          ? <button type="button" className="btn-secondary" disabled={!!action.pending} onClick={() => void setStatus('CLOSED')}>{t('End the class')}</button>
          : c.status === 'ARCHIVED' ? <button type="button" className="btn-primary" disabled={!!action.pending} onClick={() => void setStatus(c.members.some((m) => m.lastActiveAt) ? 'CLOSED' : 'DRAFT')}><MIcon name="refresh" size={15} /> {t('Bring back')}</button>
          : <><button type="button" className="btn-secondary" disabled={!!action.pending} onClick={() => void setStatus('ARCHIVED')}><MIcon name="inbox" size={15} /> {t('Archive')}</button><button type="button" className="btn-primary" disabled={!!action.pending} onClick={() => void setStatus('OPEN')}>{action.pending === 'status' ? <Spinner /> : <MIcon name="send" size={15} />} {t('Open the class')}</button></>)}
      />
      {!c.telegramEnabled ? <Note>{t('The Telegram bot isn’t set up yet. Ask an administrator to add the bot token.')}</Note>
        : !c.appReady && <Note>{t('The bot can’t open lessons yet: the website address (PUBLIC_SITE_URL) must start with https.')}</Note>}
      <Tabs<Tab> label={t('Self-paced class')} value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })}
        items={[
          { value: 'lessons', label: t('Lessons'), count: c.weeks.length, icon: 'courses' },
          ...(canEdit ? [{ value: 'verses' as const, label: t('Bible verses'), count: c.versesToCheck || undefined, icon: 'check' }] : []),
          { value: 'students', label: t('Students'), count: students.length, icon: 'people' },
          ...(canEdit ? [{ value: 'settings' as const, label: t('Settings'), icon: 'settings' }] : []),
        ]} />
      {/* Kept in place while another tab is open, so unsaved lessons are not lost. */}
      <div hidden={tab !== 'lessons'} className="space-y-5">
        <div className="rounded-xl border border-slate-200 empty:hidden">
          <TranslationTabs key={c.id} path="study" id={c.id} fields={[]} describe={(path) => describeText(c, path, t)} tab={langTab} onTab={setLangTab} editable={canEdit} mayShow={canEdit} version={`${c.outlineAt} ${c.title} ${c.description}`} />
        </div>
        <div hidden={langTab !== 'original'}><LessonsEditor key={c.id} c={c} canEdit={canEdit} onSaved={setData} onDirty={setDirty} /></div>
      </div>
      {/* Loaded again after the lessons are saved, for their new readings. */}
      {tab === 'verses' && canEdit && <VersesTab key={c.outlineAt} classId={c.id} onLeft={(versesToCheck) => setData((now) => now && { ...now, versesToCheck })} />}
      {tab === 'students' && <Students c={c} canEdit={canEdit} setData={setData} />}
      {tab === 'settings' && canEdit && (
        <div className="space-y-6">
          {/* Shows the saved values again after each save. */}
          <SettingsForm existing={c} onSaved={(next) => { setData(next); toast.success(t('Settings saved')); }} />
          {can('classes', 'delete') && <button type="button" className="btn text-red-700 hover:bg-red-50" disabled={!!action.pending} onClick={() => void remove()}><MIcon name="trash" size={15} /> {t('Delete class')}</button>}
        </div>
      )}
    </div>
  );
}

const Note = ({ children }: { children: string }) => <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200"><MIcon name="alert" size={16} className="mt-0.5" /> {children}</p>;

/** Which part of the class a translatable text is ("items.<id>.body"), and its place in reading order. */
function describeText(c: Detail, path: string, t: TFn): { label: string; order: number } {
  const [head, id = '', part = '', n] = path.split('.');
  if (head === 'title' || head === 'description') return { label: t(head === 'title' ? 'Class name' : 'What it is about'), order: head === 'title' ? 0 : 1 };
  let order = 2;
  for (const [w, week] of c.weeks.entries()) {
    const where = t('Week {n}', { n: w + 1 });
    if (week.id === id) return { label: `${where} · ${t(part === 'title' ? 'Title' : 'Introduction')}`, order: order + (part === 'title' ? 0 : 1) };
    order += 2;
    for (const item of week.items) {
      if (item.id === id) return { label: `${where} · ${t(part === 'title' ? 'Title' : part === 'passage' ? 'Bible reading' : 'Lesson text')}`, order: order + (part === 'title' ? 0 : part === 'passage' ? 1 : 2) };
      order += 3;
      for (const [i, q] of item.questions.entries()) {
        if (`${item.id}_${q.id}` === id) return { label: `${where} · ${t('Question {n}', { n: i + 1 })}${part === 'options' ? ` · ${t('Answer {n}', { n: Number(n) + 1 })}` : part === 'explanation' ? ` · ${t('Explanation')}` : ''}`, order: order + (part === 'text' ? 0 : part === 'options' ? 1 + Number(n) : 9) };
        order += 10;
      }
    }
  }
  return { label: path, order };
}

/* ---------------------------------------------------------------- lessons */

const load = (c: Detail): Week[] => c.weeks.map((w) => ({ id: w.id, key: w.id, title: w.title, summary: w.summary, items: w.items.map((i) => ({ ...i, key: i.id })) }));
const newItem = (kind: Item['kind']): Item => ({ key: key(), kind, title: '', passage: null, body: null, videoUrl: null, fileUrl: null, questions: kind === 'QUIZ' ? [newQuestion()] : [] });
const newQuestion = (): Question => ({ id: key(), text: '', options: ['', ''], answer: 0, explanation: null });
const move = <V,>(list: V[], from: number, to: number) => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; };
const replace = <V,>(list: V[], at: number, value: V) => list.map((x, i) => (i === at ? value : x));

/** The first thing to correct before saving, and which lesson it is in. */
function problem(weeks: Week[], t: TFn): { text: string; item?: string } | null {
  for (const [n, w] of weeks.entries()) {
    if (!w.title.trim()) return { text: t('Give week {n} a title.', { n: n + 1 }) };
    for (const i of w.items) {
      if (!i.title.trim()) return { text: t('Week {n}: give every lesson and quiz a title.', { n: n + 1 }), item: i.key };
      if (i.videoUrl && !/^https?:\/\/\S+$/i.test(i.videoUrl.trim())) return { text: t('“{title}”: the video link must start with https://', { title: i.title }), item: i.key };
      if (i.kind === 'QUIZ' && i.questions.some((q) => !q.text.trim() || q.options.some((o) => !o.trim()))) return { text: t('“{title}”: write every question and all its answers, or remove the empty ones.', { title: i.title }), item: i.key };
    }
  }
  return null;
}

function LessonsEditor({ c, canEdit, onSaved, onDirty }: { c: Detail; canEdit: boolean; onSaved: (c: Detail) => void; onDirty: (d: boolean) => void }) {
  const { t } = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const [weeks, setWeeks] = useState(() => load(c));
  /** The version these lessons were loaded from; a newer one on the server means someone else saved. */
  const [base, setBase] = useState(c.outlineAt);
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const { run, pending, error, setError } = useSubmit();

  // Lessons saved elsewhere are taken over unless there is unsaved work.
  useEffect(() => { if (!dirty && c.outlineAt !== base) { setWeeks(load(c)); setBase(c.outlineAt); } }, [c, dirty, base]);
  useEffect(() => { onDirty(dirty); }, [dirty, onDirty]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (next: Week[]) => { setWeeks(next); setDirty(true); setError(null); };
  const setWeek = (n: number, w: Week) => change(replace(weeks, n, w));

  function save() {
    const wrong = problem(weeks, t);
    if (wrong) { setError(wrong.text); if (wrong.item) setOpen(wrong.item); return; }
    void run(async () => {
      const next = await api<Detail>(`/manage/study/${c.id}/outline`, { method: 'PUT', json: { outlineAt: base, weeks } });
      const fresh = load(next);
      // Keep the lesson being edited open: new ones now have their saved id.
      const at = weeks.flatMap((w) => w.items).findIndex((i) => i.key === open);
      setOpen(fresh.flatMap((w) => w.items)[at]?.key ?? null);
      setWeeks(fresh);
      setBase(next.outlineAt);
      setDirty(false);
      onSaved(next);
      toast.success(t('Lessons saved'));
    });
  }
  async function removeWeek(n: number) {
    const w = weeks[n];
    if (w.items.length && !(await confirm({ title: t('Remove this week?'), subject: w.title || t('Week {n}', { n: n + 1 }), message: t('Its lessons and what students did in them are deleted when you save.'), confirmLabel: t('Remove week'), icon: 'trash', danger: true }))) return;
    change(weeks.filter((_, i) => i !== n));
  }
  async function removeItem(n: number, at: number) {
    const i = weeks[n].items[at];
    if (i.id && !(await confirm({ title: t(i.kind === 'QUIZ' ? 'Remove this quiz?' : 'Remove this lesson?'), subject: i.title, message: t('What students did in it is deleted when you save.'), confirmLabel: t('Remove'), icon: 'trash', danger: true }))) return;
    setWeek(n, { ...weeks[n], items: weeks[n].items.filter((_, k) => k !== at) });
  }

  if (!weeks.length) {
    return (
      <div className="card">
        <EmptyState icon="courses" title={t('No weeks yet')} text={t('A week holds a few lessons, with a quiz wherever you want to check understanding.')}
          action={canEdit && <button type="button" className="btn-primary" onClick={() => change([{ key: key(), title: '', summary: null, items: [newItem('LESSON')] }])}><MIcon name="plus" size={15} /> {t('Add the first week')}</button>} />
      </div>
    );
  }
  return (
    <div className="space-y-5">
      {weeks.map((w, n) => (
        <section key={w.key} className="card overflow-hidden" aria-label={t('Week {n}', { n: n + 1 })}>
          <div className="space-y-3 border-b border-slate-200 bg-slate-50 p-4 sm:px-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-600">{t('Week {n}', { n: n + 1 })}{c.status === 'OPEN' && c.release === 'WEEKLY' && n >= c.openWeeks && <span className="font-normal"> · {t('not open yet')}</span>}</p>
              {canEdit && <Arrange at={n} count={weeks.length} what={w.title || t('Week {n}', { n: n + 1 })} onMove={(to) => change(move(weeks, n, to))} onRemove={() => void removeWeek(n)} />}
            </div>
            <input className="input font-semibold" aria-label={t('Title of week {n}', { n: n + 1 })} placeholder={t('What is this week about?')} maxLength={160} disabled={!canEdit} value={w.title} onChange={(e) => setWeek(n, { ...w, title: e.target.value })} />
            <input className="input" aria-label={t('Introduction to week {n}', { n: n + 1 })} placeholder={t('A short introduction (optional)')} maxLength={1000} disabled={!canEdit} value={w.summary ?? ''} onChange={(e) => setWeek(n, { ...w, summary: e.target.value })} />
          </div>
          <ul className="divide-y divide-slate-200">
            {w.items.map((i, at) => (
              <li key={i.key}>
                <div className="flex items-center gap-2 px-4 py-2.5 sm:px-5">
                  <button type="button" aria-expanded={open === i.key} onClick={() => setOpen(open === i.key ? null : i.key)} className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${i.kind === 'QUIZ' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'}`}><MIcon name={i.kind === 'QUIZ' ? 'check' : 'courses'} size={15} /></span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink-900">{i.title || t('Untitled')}</span>
                      <span className="block truncate text-xs text-slate-500">{i.kind === 'QUIZ' ? `${t('Quiz')} · ${t(i.questions.length === 1 ? '{n} question' : '{n} questions', { n: i.questions.length })}` : [t('Lesson'), i.passage].filter(Boolean).join(' · ')}</span>
                    </span>
                  </button>
                  {canEdit && <Arrange at={at} count={w.items.length} what={i.title || t('Untitled')} onMove={(to) => setWeek(n, { ...w, items: move(w.items, at, to) })} onRemove={() => void removeItem(n, at)} />}
                </div>
                {open === i.key && <fieldset disabled={!canEdit} className="border-t border-slate-100 px-4 pt-4 pb-6 sm:px-5"><ItemEditor item={i} onChange={(x) => setWeek(n, { ...w, items: replace(w.items, at, x) })} /></fieldset>}
              </li>
            ))}
          </ul>
          {canEdit && (
            <div className="flex flex-wrap gap-2 border-t border-slate-200 p-4 sm:px-5">
              {(['LESSON', 'QUIZ'] as const).map((kind) => (
                <button key={kind} type="button" className="btn-secondary !py-2" onClick={() => { const i = newItem(kind); setWeek(n, { ...w, items: [...w.items, i] }); setOpen(i.key); }}><MIcon name="plus" size={14} /> {t(kind === 'QUIZ' ? 'Add a quiz' : 'Add a lesson')}</button>
              ))}
            </div>
          )}
        </section>
      ))}
      {canEdit && (
        <div className="sticky bottom-0 z-10 space-y-3 border-t border-slate-200 bg-white py-4">
          <FormAlert error={error} onDismiss={() => setError(null)} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="btn-secondary" onClick={() => change([...weeks, { key: key(), title: '', summary: null, items: [] }])}><MIcon name="plus" size={15} /> {t('Add a week')}</button>
            <div className="flex items-center gap-3">
              {dirty && <span className="text-sm text-amber-700">{t('Unsaved changes')}</span>}
              <SubmitButton type="button" className="btn-primary" pending={pending} pendingLabel={t('Saving…')} disabled={!dirty} onClick={save}><MIcon name="save" size={15} /> {t('Save lessons')}</SubmitButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Move up, move down and remove. */
function Arrange({ at, count, what, onMove, onRemove }: { at: number; count: number; what: string; onMove: (to: number) => void; onRemove: () => void }) {
  const { t } = useT();
  const cls = 'rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-ink-900 disabled:opacity-30';
  const label = (s: string) => ({ 'aria-label': t(s, { name: what }), title: t(s, { name: what }) });
  return (
    <span className="flex shrink-0">
      <button type="button" className={cls} disabled={at === 0} {...label('Move “{name}” up')} onClick={() => onMove(at - 1)}><MIcon name="left" size={15} className="rotate-90" /></button>
      <button type="button" className={cls} disabled={at === count - 1} {...label('Move “{name}” down')} onClick={() => onMove(at + 1)}><MIcon name="right" size={15} className="rotate-90" /></button>
      <button type="button" className={`${cls} hover:!bg-red-50 hover:!text-red-700`} {...label('Remove “{name}”')} onClick={onRemove}><MIcon name="trash" size={15} /></button>
    </span>
  );
}

function ItemEditor({ item, onChange }: { item: Item; onChange: (i: Item) => void }) {
  const { t } = useT();
  const id = `i-${item.key}`;
  const set = (patch: Partial<Item>) => onChange({ ...item, ...patch });
  const quiz = item.kind === 'QUIZ';
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className={quiz ? 'sm:col-span-2' : ''}>
          <label className="label" htmlFor={`${id}-title`}>{t('Title')}</label>
          <input id={`${id}-title`} className="input" maxLength={160} value={item.title} onChange={(e) => set({ title: e.target.value })} placeholder={t(quiz ? 'e.g. Check: Mark 1–4' : 'e.g. Jesus begins his work')} />
        </div>
        {!quiz && (
          <>
            <div>
              <label className="label" htmlFor={`${id}-passage`}>{t('Bible reading')}</label>
              <input id={`${id}-passage`} className="input" maxLength={200} value={item.passage ?? ''} onChange={(e) => set({ passage: e.target.value })} placeholder={t('e.g. Mark 1:1–20')} />
              <p className="mt-1 text-xs text-slate-500">{t('Written like this, students can open the verses inside the lesson, once you approve them under “Bible verses”.')}</p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor={`${id}-body`}>{t('Lesson text')}</label>
              <textarea id={`${id}-body`} className="input [field-sizing:content] max-h-[36rem] min-h-40 leading-relaxed" maxLength={30000} value={item.body ?? ''} onChange={(e) => set({ body: e.target.value })} />
              <p className="mt-1 text-xs text-slate-500">{t('Leave an empty line between paragraphs. Start a line with ## for a heading, or - for a list.')}</p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor={`${id}-video`}>{t('Video link')}</label>
              <input id={`${id}-video`} type="url" className="input" value={item.videoUrl ?? ''} onChange={(e) => set({ videoUrl: e.target.value })} placeholder="https://youtube.com/…" />
              {/^https?:\/\/\S+\.\S/i.test(item.videoUrl?.trim() ?? '') && !parseVideo(item.videoUrl) && <p role="status" className="mt-1 text-xs font-medium text-amber-700">{t('This link can’t play inside the lesson, so students would have to leave the app. Use a video on YouTube, Vimeo, Facebook, Google Drive, Dailymotion or TikTok, or an MP4 file.')}</p>}
            </div>
            <div className="sm:col-span-2"><FieldInput field={{ name: `file-${item.key}`, label: 'File to read or listen to', type: 'media' }} value={item.fileUrl} onChange={(x) => set({ fileUrl: x || null })} /></div>
          </>
        )}
      </div>
      {quiz && (
        <>
          <ol className="space-y-5">
            {item.questions.map((q, n) => (
              <li key={q.id}><QuestionEditor q={q} n={n} onChange={(x) => set({ questions: replace(item.questions, n, x) })} onRemove={item.questions.length > 1 ? () => set({ questions: item.questions.filter((_, i) => i !== n) }) : undefined} /></li>
            ))}
          </ol>
          <button type="button" className="btn-secondary !py-2" onClick={() => set({ questions: [...item.questions, newQuestion()] })}><MIcon name="plus" size={14} /> {t('Add a question')}</button>
        </>
      )}
    </div>
  );
}

function QuestionEditor({ q, n, onChange, onRemove }: { q: Question; n: number; onChange: (q: Question) => void; onRemove?: () => void }) {
  const { t } = useT();
  const removeOption = (at: number) => onChange({ ...q, options: q.options.filter((_, i) => i !== at), answer: q.answer === at ? 0 : q.answer > at ? q.answer - 1 : q.answer });
  return (
    <fieldset className="rounded-lg border border-slate-200 p-4">
      <legend className="px-1 text-sm font-semibold text-ink-900">{t('Question {n}', { n: n + 1 })}</legend>
      <div className="flex gap-2">
        <textarea className="input min-h-12 [field-sizing:content]" aria-label={t('Question {n}', { n: n + 1 })} maxLength={500} value={q.text} onChange={(e) => onChange({ ...q, text: e.target.value })} placeholder={t('Write the question')} />
        {onRemove && <button type="button" className="h-fit rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-700" aria-label={t('Remove question {n}', { n: n + 1 })} title={t('Remove question {n}', { n: n + 1 })} onClick={onRemove}><MIcon name="trash" size={15} /></button>}
      </div>
      <p className="mt-4 mb-2 text-xs text-slate-500">{t('Mark the circle beside the right answer.')}</p>
      <div className="space-y-2">
        {q.options.map((o, i) => (
          <div key={i} className="flex items-center gap-3">
            <input type="radio" name={`answer-${q.id}`} checked={q.answer === i} onChange={() => onChange({ ...q, answer: i })} aria-label={t('Answer {n} is right', { n: i + 1 })} />
            <input className={`input !py-2 ${q.answer === i ? '!border-emerald-500' : ''}`} maxLength={300} aria-label={t('Answer {n}', { n: i + 1 })} placeholder={t('Answer {n}', { n: i + 1 })} value={o} onChange={(e) => onChange({ ...q, options: replace(q.options, i, e.target.value) })} />
            {q.options.length > 2 && <button type="button" className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-ink-900" aria-label={t('Remove answer {n}', { n: i + 1 })} onClick={() => removeOption(i)}><MIcon name="x" size={14} /></button>}
          </div>
        ))}
      </div>
      {q.options.length < 6 && <button type="button" className="mt-3 text-sm font-medium text-brand-700 hover:underline" onClick={() => onChange({ ...q, options: [...q.options, ''] })}>{t('Add an answer')}</button>}
      <input className="input mt-4 !py-2" maxLength={1000} aria-label={t('Explanation for question {n}', { n: n + 1 })} placeholder={t('Why it is right, shown after passing (optional)')} value={q.explanation ?? ''} onChange={(e) => onChange({ ...q, explanation: e.target.value })} />
    </fieldset>
  );
}

/* --------------------------------------------------------------- students */

function InviteGroups({ c, setData, action }: { c: Detail; setData: (c: Detail) => void; action: ReturnType<typeof useAction> }) {
  const { t } = useT();
  const toast = useToast();
  const { can } = useAuth();
  const confirm = useConfirm();
  const { data } = useApi<{ items: { id: string; name: string; people: number }[] }>('/manage/groups');
  const invited = new Set(c.groups.map((g) => g.id));
  const others = (data?.items ?? []).filter((g) => !invited.has(g.id));
  async function invite(id: string) {
    const g = others.find((x) => x.id === id);
    if (!g || !(await confirm({
      title: t('Invite {name}?', { name: g.name }),
      message: c.status === 'OPEN' ? t('All {n} people join this class and are told on Telegram now. People you add to the group later join too.', { n: g.people }) : t('All {n} people join this class and are told when you open it. People you add to the group later join too.', { n: g.people }),
      confirmLabel: t('Invite the group'), icon: 'send',
    }))) return;
    void action.run('group', async () => {
      const next = await api<Detail>(`/manage/study/${c.id}/groups`, { method: 'POST', json: { groupId: id } });
      setData(next);
      toast.success(next.status === 'OPEN' ? t('{n} people joined. Told {sent} on Telegram.', { n: next.added, sent: next.sent }) : t('{n} people joined.', { n: next.added }));
    });
  }
  return (
    <section className="card p-5">
      <label className="label" htmlFor="study-group">{t('Invite a group')}</label>
      {c.groups.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {c.groups.map((g) => (
            <li key={g.id} className="flex items-center gap-1 rounded-lg bg-slate-100 py-1 pr-1 pl-3 text-sm font-medium text-ink-900">
              {g.name}
              <button type="button" className="rounded p-1 text-slate-500 hover:bg-white hover:text-ink-900" disabled={!!action.pending} aria-label={t('Stop inviting {name}', { name: g.name })} title={t('Stop inviting {name}. People already in the class stay.', { name: g.name })}
                onClick={() => void action.run('ungroup', async () => setData(await api<Detail>(`/manage/study/${c.id}/groups/${g.id}`, { method: 'DELETE' })))}><MIcon name="x" size={13} /></button>
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && c.status !== 'CLOSED' && c.status !== 'ARCHIVED' && (
        <Select id="study-group" className="max-w-md" value="" disabled={!!action.pending} onChange={(v) => void invite(v)}
          options={[{ value: '', label: t('Choose a group') }, ...others.map((g) => ({ value: g.id, label: `${g.name} (${g.people})` }))]} />
      )}
      {data && !data.items.length && <p className="text-sm text-slate-500">{t('There are no groups yet.')} {can('people', 'create') && <Link className="link" to="/manage/groups/new">{t('Create a group')}</Link>}</p>}
    </section>
  );
}

function ShareLink({ url, open }: { url: string; open: boolean }) {
  const { t } = useT();
  const toast = useToast();
  return (
    <section className="card p-5">
      <h3 className="label">{t('Link to share')}</h3>
      <div className="flex max-w-xl items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
        <code className="min-w-0 flex-1 truncate text-xs text-slate-700">{url}</code>
        <button type="button" className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-ink-900" aria-label={t('Copy the link')} title={t('Copy the link')} onClick={() => void navigator.clipboard?.writeText(url).then(() => toast.success(t('Link copied')))}><MIcon name="copy" size={14} /></button>
      </div>
      <p className="mt-2 text-xs text-slate-500">{open ? t('Post it in your Telegram channel or group. It opens the bot, and people join from there.') : t('It works once the class is open.')}</p>
    </section>
  );
}

function Students({ c, canEdit, setData }: { c: Detail; canEdit: boolean; setData: (c: Detail) => void }) {
  const { t, locale } = useT();
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const action = useAction();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const x = setTimeout(() => setTerm(q.trim()), 250); return () => clearTimeout(x); }, [q]);
  const { data: found } = useApi<{ id: string; fullName: string; phone: string | null }[]>(canEdit && term.length >= 2 ? `/manage/people/lookup?q=${encodeURIComponent(term)}` : null);
  const items = useMemo(() => c.weeks.flatMap((w, n) => w.items.map((i) => ({ ...i, week: n + 1 }))), [c.weeks]);
  const here = new Map(c.members.map((m) => [m.personId, m]));
  const active = c.members.filter((m) => m.status !== 'DROPPED');
  const average = active.length ? Math.round(active.reduce((s, m) => s + m.percent, 0) / active.length) : 0;
  const recent = active.filter((m) => m.lastActiveAt && Date.now() - +new Date(m.lastActiveAt) < 7 * 86400_000).length;

  const base = `/manage/study/${c.id}/members`;
  const add = (p: { id: string; fullName: string }) => action.run('add', async () => {
    const next = await api<Detail>(base, { method: 'POST', json: { personId: p.id } });
    setData(next);
    setQ('');
    const m = next.members.find((x) => x.personId === p.id);
    toast.success(next.sent ? t('{name} added and told on Telegram', { name: p.fullName }) : t('{name} added', { name: p.fullName }));
    if (m && !m.telegram) setOpen(m.id);
  });
  const patch = (m: Member, status: Member['status']) => action.run(m.id, async () => setData(await api<Detail>(`${base}/${m.id}`, { method: 'PATCH', json: { status } })));
  async function setStatus(m: Member, status: Member['status']) {
    if (status === 'DROPPED' && !(await confirm({ title: t('Take {name} out of this class?', { name: m.name }), message: t('They no longer see it in Telegram. Their progress is kept, and you can put them back.'), confirmLabel: t('Take out'), danger: true }))) return;
    void patch(m, status);
  }

  return (
    <div className="space-y-5">
      {active.length > 0 && (
        <StatRow>
          <StatCard icon="people" label={t('Students')} value={active.length} hint={t('{n} connected to Telegram', { n: active.filter((m) => m.telegram).length })} />
          <StatCard icon="clock" label={t('Active in the last 7 days')} value={recent} />
          <StatCard icon="courses" label={t('Average progress')} value={`${average}%`} />
          <StatCard icon="check" label={t('Finished')} value={active.filter((m) => m.status === 'COMPLETED').length} />
        </StatRow>
      )}

      {canEdit && <InviteGroups c={c} setData={setData} action={action} />}
      {c.access !== 'INVITED' && c.shareUrl && <ShareLink url={c.shareUrl} open={c.status === 'OPEN'} />}

      {canEdit && (
        <section className="card p-5">
          <label className="label" htmlFor="study-find">{t('Add a student')}</label>
          <input id="study-find" className="input-search" placeholder={t('Search by name or phone…')} value={q} onChange={(e) => setQ(e.target.value)} />
          {term.length >= 2 && (
            <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
              {(found ?? []).map((p) => {
                const m = here.get(p.id);
                const inClass = !!m && m.status !== 'DROPPED';
                return (
                  <li key={p.id}>
                    <button type="button" disabled={inClass || !!action.pending} onClick={() => void add(p)} className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 disabled:opacity-50">
                      <Avatar name={p.fullName} size="sm" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink-900">{p.fullName}</span><span className="block text-xs text-slate-500">{p.phone ?? t('No phone')}</span></span>
                      <span className="text-xs font-semibold text-brand-700">{inClass ? t('In class') : t('Add')}</span>
                    </button>
                  </li>
                );
              })}
              {found?.length === 0 && <li className="px-2 py-3 text-sm text-slate-500">{t('No one in the register matches “{q}”.', { q: term })}</li>}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">{t('Students are chosen from the people register.')} {can('people', 'create') && <Link className="link" to="/manage/people/new">{t('Register a new person')}</Link>}</p>
        </section>
      )}

      <div className="card overflow-hidden">
        {c.members.length === 0 ? <EmptyState icon="people" title={t('No students yet.')} text={c.access !== 'INVITED' ? t('People connected to the bot can also join by themselves once the class is open.') : undefined} /> : (
          <ul className="divide-y divide-slate-100">
            {c.members.map((m) => {
              const done = new Map(m.progress.map((p) => [p.itemId, p]));
              return (
                <li key={m.id} className={m.status === 'DROPPED' ? 'opacity-60' : ''}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-5">
                    <button type="button" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)} className="flex min-w-0 flex-1 basis-56 items-center gap-3 text-left">
                      <Avatar name={m.name} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-ink-900">{m.name}</span>
                        <span className="block text-xs text-slate-500">
                          <span className={m.telegram ? 'text-sky-700' : 'text-amber-700'}>{m.telegram ? t('Telegram ✓') : t('No Telegram')}</span>{!m.personId && ` · ${t('Not in the register')}`}
                          {' · '}{m.lastActiveAt ? t('Last active {date}', { date: churchLocal(m.lastActiveAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) }) : t('Not started')}
                        </span>
                      </span>
                    </button>
                    <span className="w-40 text-sm">
                      <span className="flex justify-between text-xs text-slate-600 tabular-nums"><span>{m.finished}/{m.total}</span><span>{m.percent}%</span></span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-200"><span className={`block h-full rounded-full ${m.percent === 100 ? 'bg-emerald-600' : 'bg-brand-700'}`} style={{ width: `${m.percent}%` }} /></span>
                    </span>
                    {canEdit && (
                      <Select className={`!w-36 ${TOOLBAR_SELECT}`} aria-label={t('Enrolment')} value={m.status} disabled={!!action.pending} onChange={(v) => void setStatus(m, v as Member['status'])}
                        options={[{ value: 'ENROLLED', label: t('Enrolled') }, { value: 'COMPLETED', label: t('Completed') }, { value: 'DROPPED', label: t('Taken out') }]} />
                    )}
                  </div>
                  {open === m.id && (
                    <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-5">
                      {canEdit && m.personId && !m.telegram && c.telegramEnabled && <TelegramLinkCard compact endpoint={`${base}/${m.id}/telegram-link`} connected={false} name={m.name} />}
                      {canEdit && m.telegram && c.status === 'OPEN' && m.status === 'ENROLLED' && m.nextId && (
                        <button type="button" className="btn-secondary !py-2" disabled={!!action.pending} onClick={() => void action.run(`r-${m.id}`, async () => setData(await api<Detail>(`${base}/${m.id}/remind`, { method: 'POST' })), t('Reminder sent to {name}', { name: m.name }))}>
                          {action.pending === `r-${m.id}` ? <Spinner className="h-3.5 w-3.5" /> : <MIcon name="send" size={14} />} {t('Send a reminder')}
                        </button>
                      )}
                      <ul className="grid gap-x-8 gap-y-1 text-sm lg:grid-cols-2">
                        {items.map((i) => {
                          const p = done.get(i.id);
                          return (
                            <li key={i.id} className="flex items-center gap-2 py-1">
                              <span className={p?.doneAt ? 'text-emerald-600' : 'text-slate-300'} title={p?.doneAt ? t('Done') : t('Not done')}><MIcon name={p?.doneAt ? 'check' : 'clock'} size={15} /></span>
                              <span className="min-w-0 flex-1 truncate text-ink-900"><span className="text-slate-500">{t('Week {n}', { n: i.week })} · </span>{i.title}</span>
                              {i.kind === 'QUIZ' && p && p.attempts > 0 && <span className="shrink-0 text-xs text-slate-600 tabular-nums">{p.bestScore}% · {t(p.attempts === 1 ? '{n} try' : '{n} tries', { n: p.attempts })}</span>}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
