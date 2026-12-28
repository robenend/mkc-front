import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ErrorState } from '../../components/ui';
import { FormAlert, Spinner, SubmitButton, useAction, useToast } from '../../components/feedback';
import { Select } from '../../components/Select';
import { api, ApiError, qs, useApi } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { churchLocal, ethiopianClock, ethiopianDate, ethiopianDayMonth, ethiopianDayParts, ethiopianWhen, fromChurchInput, isChurchToday, toChurchInput } from '../../lib/churchTime';
import { clock12 } from '../../lib/format';
import { Lang, TFn, useT } from '../../lib/i18n';
import { Avatar } from './cells';
import { MIcon } from './ManageLayout';
import { TelegramLinkCard } from './People';
import { PERSON_STAGES } from './resources';
import { EmptyState, PageHeader, Tabs } from './kit';
import { ClassListSkeleton, ClassSkeleton, DescriptionLines, WeekSkeleton } from './skeletons';

/* ------------------------------------------------------------------ types */

interface Slot { day: number; start: string; end?: string | null; location?: string | null }
interface Person { id: string; name: string }
interface SessionRow {
  id: string; startsAt: string; endsAt: string | null; originalStartsAt: string | null;
  status: 'SCHEDULED' | 'HELD' | 'CANCELLED'; topic: string | null; location: string | null; note: string | null;
  _count?: { attendance: number };
}
interface ClassRow {
  id: string; name: string; location: string | null; schedule: Slot[]; startsOn: string; endsOn: string | null;
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'; notes: string | null;
  course: { id: string; name: string; sessionCount: number | null; passCount: number | null; ethiopianTime: boolean };
  teacher: Person; assistant: Person | null; teacherId: string; assistantId: string | null; courseId: string;
}
interface ListResponse {
  items: (ClassRow & { _count: { members: number }; sessions: Pick<SessionRow, 'id' | 'startsAt' | 'originalStartsAt' | 'location'>[] })[];
  total: number;
  week: (SessionRow & { class: { id: string; name: string; location: string | null; teacher: Person; course?: { ethiopianTime: boolean } } })[];
  canManage: boolean;
  canCreate: boolean;
}
interface Member {
  id: string; personId: string; status: 'ENROLLED' | 'COMPLETED' | 'DROPPED'; attended: number;
  person: { id: string; fullName: string; phone: string | null; email: string | null; stage: string; telegram: boolean };
}
interface ClassDetail extends ClassRow {
  members: Member[];
  sessions: SessionRow[];
  attendance: { sessionId: string; personId: string; status: 'PRESENT' | 'ABSENT' | 'EXCUSED' }[];
  heldCount: number;
  canManage: boolean;
  telegramEnabled: boolean;
  notified?: number;
  delivery?: Delivery | null;
}
interface Delivery { enabled: boolean; enrolled: number; connected: number; sent: number }

/** Plain words for who was told about a change on Telegram, so silence is never a mystery. */
function deliveryText(t: TFn, d: Delivery | null | undefined): { text: string; reached: boolean } | null {
  if (!d) return null;
  if (!d.enabled) return { text: t('The Telegram bot is not set up, so students were not messaged.'), reached: false };
  if (d.enrolled === 0) return { text: t('This class has no students yet, so nobody was messaged on Telegram.'), reached: false };
  if (d.connected === 0) {
    return {
      text: d.enrolled === 1
        ? t('The student has not connected Telegram yet, so nobody was messaged. Send them their link from the Students tab.')
        : t('None of the {n} students have connected Telegram yet, so nobody was messaged. Send them their link from the Students tab.', { n: d.enrolled }),
      reached: false,
    };
  }
  const missing = d.enrolled - d.connected;
  const parts = [t(d.enrolled === 1 ? 'Told {sent} of {n} student on Telegram.' : 'Told {sent} of {n} students on Telegram.', { sent: d.sent, n: d.enrolled })];
  if (missing > 0) parts.push(t(missing === 1 ? "{n} hasn't connected yet." : "{n} haven't connected yet.", { n: missing }));
  if (d.sent < d.connected) parts.push(t('Some messages could not be delivered.'));
  return { text: parts.join(' '), reached: d.sent > 0 };
}

/** How many enrolled students can be reached on Telegram right now. */
const reach = (c: ClassDetail) => {
  const enrolled = c.members.filter((m) => m.status === 'ENROLLED');
  return { enrolled: enrolled.length, connected: enrolled.filter((m) => m.person.telegram).length };
};

/* Kept in English; translated where shown. */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const CLASS_STATUS: Record<ClassRow['status'], { label: string; tone: 'sky' | 'emerald' | 'slate' | 'red' }> = {
  PLANNED: { label: 'Planned', tone: 'sky' }, ACTIVE: { label: 'Running', tone: 'emerald' }, COMPLETED: { label: 'Completed', tone: 'slate' }, CANCELLED: { label: 'Cancelled', tone: 'red' },
};

/*
 * Class times are shown and typed in church time (Ethiopia), wherever this browser is. `eth` is the language
 * to write Ethiopian dates and times in, for courses that use them; null for the international ones. Only
 * one clock is ever shown: two times side by side read as two different times.
 */
type Eth = Lang | null;
const fmtDay = (d: string, t: TFn, locale: string, eth: Eth) => {
  const x = churchLocal(d);
  return `${t(SHORT_DAYS[x.getDay()])} ${eth ? ethiopianDayMonth(d, eth) : x.toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`;
};
const fmtClock = (start: string, end: string | null | undefined, eth: Eth) => (eth ? ethiopianClock(start, end, eth) : clock12(start, end));
const fmtTime = (start: string, end: string | null, eth: Eth) => fmtClock(toChurchInput(start).slice(11), end && toChurchInput(end).slice(11), eth);
const fmtMoved = (d: string, t: TFn, locale: string, eth: Eth) => t('Moved from {when}', { when: `${fmtDay(d, t, locale, eth)}${eth ? ',' : ''} ${fmtTime(d, null, eth)}` });
const scheduleText = (s: Slot[], t: TFn, eth: Eth) => s.map((x) => `${t(SHORT_DAYS[x.day])}${eth ? ',' : ''} ${fmtClock(x.start, x.end, eth)}${x.location ? ` (${x.location})` : ''}`).join(' · ');
const isToday = (d: string) => isChurchToday(d);
/** Moved to a different time than first planned (moving it back again does not count). */
const isMoved = (s: Pick<SessionRow, 'startsAt' | 'originalStartsAt'>) => !!s.originalStartsAt && +new Date(s.originalStartsAt) !== +new Date(s.startsAt);
const stageLabel = (t: TFn, stage: string) => (PERSON_STAGES[stage] ? t(PERSON_STAGES[stage]) : stage);

/* ------------------------------------------------- small shared pieces */

const BADGE_TONES = {
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  sky: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  slate: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  brand: 'bg-brand-50 text-brand-700 ring-brand-700/15',
};
export type BadgeTone = keyof typeof BADGE_TONES;

/** Soft status badge with a dot (management pages). */
export function Badge({ tone = 'slate', dot = true, children }: { tone?: BadgeTone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${BADGE_TONES[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

/** Segmented control for list filters. Labels are shown as given (translate before passing). */
export function Segmented<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: { value: V; label: ReactNode }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-lg bg-slate-100 p-0.5 [scrollbar-width:none]">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value || 'all'} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`shrink-0 rounded-md px-3 py-1.5 text-[0.8125rem] font-medium whitespace-nowrap transition ${on ? 'bg-white text-ink-900 shadow-sm ring-1 ring-slate-900/5' : 'text-slate-600 hover:text-ink-900'}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Compact select for toolbars (the shared Select is sized for forms). */
export const TOOLBAR_SELECT = '[&>button]:h-9 [&>button]:py-0 [&>button]:text-sm [&>button]:rounded-lg';

function ClassStatus({ status }: { status: ClassRow['status'] }) {
  const { t } = useT();
  return <Badge tone={CLASS_STATUS[status].tone}>{t(CLASS_STATUS[status].label)}</Badge>;
}

/** The same date or time as people read it in messages, for courses that use the Ethiopian calendar and clock. */
function EthiopianHint({ children, label }: { children: ReactNode; label?: string }) {
  const { t } = useT();
  return (
    <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
      <MIcon name="clock" size={13} className="mt-px shrink-0 text-slate-400" />
      <span>{label ?? t('Ethiopian:')} <span className="font-medium text-ink-900 tabular-nums">{children}</span></span>
    </p>
  );
}

/** Day of the month over the short month name. */
function DateBlock({ iso, muted, highlight, eth }: { iso: string; muted?: boolean; highlight?: boolean; eth: Eth }) {
  const { locale } = useT();
  const d = churchLocal(iso);
  const { day, month } = eth ? ethiopianDayParts(iso, eth) : { day: d.getDate(), month: d.toLocaleDateString(locale, { month: 'short' }) };
  const tone = highlight ? 'bg-brand-700 text-white' : muted ? 'bg-slate-50 text-slate-400' : 'bg-slate-100 text-ink-900';
  return (
    <span className={`flex h-12 shrink-0 flex-col items-center justify-center rounded-lg ${eth ? 'w-16 px-1' : 'w-12'} ${tone}`}>
      <span className="text-lg leading-none font-semibold tabular-nums">{day}</span>
      <span className={`mt-1 max-w-full truncate text-xs leading-none ${highlight ? 'text-white/85' : 'text-slate-500'}`}>{month}</span>
    </span>
  );
}

function SessionBadges({ s, eth }: { s: Pick<SessionRow, 'status' | 'startsAt' | 'originalStartsAt' | 'note'>; eth: Eth }) {
  const { t, locale } = useT();
  return (
    <>
      {s.status === 'CANCELLED' && <Badge tone="red">{t('Cancelled')}</Badge>}
      {s.status === 'HELD' && <Badge tone="emerald">{t('Held')}</Badge>}
      {isMoved(s) && s.status !== 'CANCELLED' && (
        <Badge tone="amber" dot={false}>{fmtMoved(s.originalStartsAt!, t, locale, eth)}</Badge>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ list */

/** Shared by the class list's header and rows, so the columns line up. Two columns on small screens. */
const CLASS_COLS = 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_4.5rem_6.5rem]';

/** The coming seven days side by side, today first. On phones, only the days that have a session. */
function WeekBoard({ week, showTeacher, title }: { week: ListResponse['week']; showTeacher: boolean; title: string }) {
  const { t, lang, locale } = useT();
  const start = +new Date(`${toChurchInput(new Date()).slice(0, 10)}T12:00:00+03:00`);
  const days = Array.from({ length: 7 }, (_, i) => new Date(start + i * 86400_000));
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-base font-semibold text-ink-900">{title}</h2>
      <ol className="overflow-hidden rounded-xl border border-slate-200 max-md:divide-y max-md:divide-slate-200 md:grid md:grid-cols-7 md:divide-x md:divide-slate-200">
        {days.map((day, i) => {
          const key = toChurchInput(day).slice(0, 10);
          const items = week.filter((s) => toChurchInput(s.startsAt).slice(0, 10) === key);
          const local = churchLocal(day);
          return (
            <li key={key} className={`min-w-0 md:min-h-44 ${items.length ? 'flex max-md:gap-4 md:flex-col' : 'hidden md:block'} ${i === 0 ? 'bg-slate-50' : ''}`}>
              <div className="p-3 max-md:w-24 max-md:shrink-0">
                <p className={`text-sm ${i === 0 ? 'font-semibold text-brand-700' : 'text-slate-500'}`}>{i === 0 ? t('Today') : t(SHORT_DAYS[local.getDay()])}</p>
                <p className={`mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums ${items.length ? 'text-ink-900' : 'text-slate-400'}`}>{local.getDate()}</p>
                <p className="mt-1.5 truncate text-xs text-slate-500" title={`${local.toLocaleDateString(locale, { dateStyle: 'long' })} · ${ethiopianDate(day, lang)}`}>{ethiopianDate(day, lang).replace(/ \d+$/, '')}</p>
              </div>
              <ul className="min-w-0 flex-1 space-y-1.5 p-1.5 max-md:py-3 max-md:pr-3">
                {items.map((s) => {
                  const cancelled = s.status === 'CANCELLED';
                  const eth = s.class.course?.ethiopianTime ? lang : null;
                  return (
                    <li key={s.id}>
                      <Link to={`/manage/classes/${s.class.id}`} title={s.class.name}
                        className={`block rounded-lg px-2.5 py-2 text-sm transition-colors ${cancelled ? 'bg-slate-100 text-slate-500 hover:bg-slate-200/70' : 'bg-brand-50 text-ink-900 hover:bg-brand-100'}`}>
                        <span className={`block text-xs font-semibold tabular-nums ${cancelled ? 'line-through' : 'text-brand-700'}`}>{fmtTime(s.startsAt, null, eth)}</span>
                        <span className="mt-0.5 line-clamp-2 leading-snug font-medium break-words">{s.class.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-slate-600">{cancelled ? t('Cancelled') : isMoved(s) ? fmtMoved(s.originalStartsAt!, t, locale, eth) : showTeacher ? s.class.teacher.name : s.location ?? s.class.location}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function ClassesList() {
  const { t, lang, locale } = useT();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'CURRENT';
  const teacherId = params.get('teacherId') ?? '';
  const { data, error, loading, reload } = useApi<ListResponse>(`/manage/classes${qs({ status, teacherId })}`);
  const { data: teachers } = useApi<Person[]>(data?.canManage ? '/manage/classes/teachers' : null);
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('Classes')}
        description={!data ? <DescriptionLines lines={2} /> : data.canManage
          ? t('Every class the church runs. Assign each one to a pastor or leader; they run the sessions and attendance, and you can step in on any class.')
          : t('The classes you teach. Cancel or move a session and your students are told on Telegram.')}
        actions={data?.canCreate && (
          <Link to="/manage/classes/new" className="btn-primary"><MIcon name="plus" size={16} /> {t('New class')}</Link>
        )}
      />

      {loading && !data && <WeekSkeleton />}
      {data && data.week.length > 0 && <WeekBoard week={data.week} showTeacher={data.canManage} title={data.canManage ? t('Across the church · next 7 days') : t('Your next 7 days')} />}

      <div className="flex flex-wrap items-center gap-2">
        <Segmented label={t('Status')} value={status} onChange={(v) => set('status', v)}
          options={[{ value: 'CURRENT', label: t('Current') }, { value: 'COMPLETED', label: t('Completed') }, { value: 'CANCELLED', label: t('Cancelled') }, { value: '', label: t('All') }]} />
        {data?.canManage && (
          <Select className={`w-full sm:ml-auto sm:!w-56 ${TOOLBAR_SELECT}`} aria-label={t('Teacher')} value={teacherId} onChange={(v) => set('teacherId', v)}
            options={[{ value: '', label: t('All teachers') }, ...(teachers ?? []).map((x) => ({ value: x.id, label: x.name }))]} />
        )}
      </div>

      {loading && !data ? <ClassListSkeleton /> : error ? <ErrorState error={error} onRetry={reload} /> : !data || data.items.length === 0 ? (
        <div className="card">
          <EmptyState icon="classes" title={t('No classes here')}
            text={data?.canCreate ? t('Create a class: choose a course, a teacher and the weekly times. Sessions are scheduled for you.') : t('When you are made the teacher of a class it appears here.')}
            action={data?.canCreate && <Link to="/manage/classes/new" className="btn-secondary"><MIcon name="plus" size={15} /> {t('New class')}</Link>} />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div aria-hidden className={`${CLASS_COLS} hidden border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-[0.8125rem] font-medium text-slate-500 lg:grid`}>
            <span>{t('Class')}</span><span>{t('Weekly time')}</span><span>{t('Next session')}</span><span>{t('Teacher')}</span><span>{t('Students')}</span><span>{t('Status')}</span>
          </div>
          <ul className="divide-y divide-slate-200">
            {data.items.map((c) => {
              const next = c.sessions[0];
              const eth = c.course.ethiopianTime ? lang : null;
              return (
                <li key={c.id}>
                  <Link to={`/manage/classes/${c.id}`} className={`group ${CLASS_COLS} items-center gap-y-3 px-4 py-4 transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2 sm:px-5`}>
                    <span className="min-w-0 max-lg:order-1">
                      <span className="block font-semibold break-words text-ink-900 group-hover:text-brand-700">{c.name}</span>
                      <span className="mt-0.5 block truncate text-sm text-slate-500">{c.course.name}</span>
                    </span>
                    <span className="min-w-0 text-sm text-ink-900 tabular-nums max-lg:order-3 max-lg:col-span-2">
                      <span className="flex flex-wrap gap-x-3 gap-y-0.5">{c.schedule.length ? c.schedule.map((s, i) => <span key={i} className={eth ? '' : 'whitespace-nowrap'}>{t(SHORT_DAYS[s.day])}{eth && ','} {fmtClock(s.start, null, eth)}</span>) : <span className="text-slate-400">{t('No weekly time')}</span>}</span>
                      {c.location && <span className="mt-0.5 block truncate text-slate-500">{c.location}</span>}
                    </span>
                    <span className="min-w-0 text-sm tabular-nums max-lg:order-4 max-lg:col-span-2">
                      {next ? (
                        <>
                          <span className="block text-ink-900"><span className="text-slate-500 lg:hidden">{t('Next:')} </span>{fmtDay(next.startsAt, t, locale, eth)}, {fmtTime(next.startsAt, null, eth)}{isMoved(next) && <span className="text-amber-700"> {t('(moved)')}</span>}</span>
                          {eth && <span className="mt-0.5 block text-slate-500">{churchLocal(next.startsAt).toLocaleDateString(locale, { dateStyle: 'medium' })}</span>}
                        </>
                      ) : <span className="text-slate-400">{t('No upcoming sessions.')}</span>}
                    </span>
                    <span className="flex min-w-0 items-center gap-2 text-sm text-ink-900 max-lg:order-5"><Avatar name={c.teacher.name} size="sm" /> <span className="truncate">{c.teacher.name}</span></span>
                    <span className="text-sm text-ink-900 tabular-nums max-lg:order-6 max-lg:text-right"><span className="max-lg:hidden">{c._count.members}</span><span className="text-slate-500 lg:hidden">{t(c._count.members === 1 ? '{n} student' : '{n} students', { n: c._count.members })}</span></span>
                    <span className="max-lg:order-2 max-lg:justify-self-end"><ClassStatus status={c.status} /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ form */

function ScheduleEditor({ value, onChange, defaultRoom, ethiopian }: { value: Slot[]; onChange: (v: Slot[]) => void; defaultRoom: string; ethiopian: boolean }) {
  const { t, lang } = useT();
  const update = (i: number, patch: Partial<Slot>) => onChange(value.map((s, j) => (i === j ? { ...s, ...patch } : s)));
  // Rooms per weekly time are rare, so the field stays hidden until asked for.
  const [rooms, setRooms] = useState(() => value.some((s) => s.location));
  return (
    <div className="space-y-2">
      {value.map((s, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
          <Select className="min-w-36 flex-1" aria-label={t('Day')} value={String(s.day)} onChange={(v) => update(i, { day: Number(v) })} options={DAYS.map((d, n) => ({ value: String(n), label: t(d) }))} />
          <div className="flex min-w-0 items-center gap-2">
            <input type="time" className="input !w-28 sm:!w-32" aria-label={t('Starts')} value={s.start} onChange={(e) => update(i, { start: e.target.value })} required />
            <span className="text-sm text-slate-400">{t('to')}</span>
            <input type="time" className="input !w-28 sm:!w-32" aria-label={t('Ends')} value={s.end ?? ''} onChange={(e) => update(i, { end: e.target.value || null })} />
          </div>
          {rooms && (
            <input className="input min-w-40 flex-1" aria-label={t('Room for this time')} value={s.location ?? ''} onChange={(e) => update(i, { location: e.target.value || null })}
              placeholder={defaultRoom ? t('Same as class ({room})', { room: defaultRoom }) : t('Room (optional)')} maxLength={200} />
          )}
          <button type="button" className="ml-auto rounded-md p-2 text-slate-400 hover:bg-white hover:text-red-600" aria-label={t('Remove this time')} title={t('Remove this time')} onClick={() => onChange(value.filter((_, j) => j !== i))}><MIcon name="trash" size={15} /></button>
          {ethiopian && s.start && <div className="w-full px-1"><EthiopianHint label={t('People will read:')}>{t(DAYS[s.day])}, {ethiopianClock(s.start, s.end, lang)}</EthiopianHint></div>}
        </div>
      ))}
      {!rooms && value.length > 0 && (
        <button type="button" className="ml-1 text-xs font-semibold text-slate-500 hover:text-brand-700" onClick={() => setRooms(true)}>{t('Meets in a different room on some days?')}</button>
      )}
      <button type="button" className="btn-row" onClick={() => onChange([...value, { day: value.length ? (value[value.length - 1].day + 2) % 7 : 2, start: value[0]?.start ?? '18:00', end: value[0]?.end ?? '19:30' }])}>
        <MIcon name="plus" size={14} /> {t('Add a weekly time')}
      </button>
    </div>
  );
}

function ClassForm({ existing, onSaved, onCancel }: { existing?: ClassDetail; onSaved: (c: ClassDetail) => void; onCancel?: () => void }) {
  const { t } = useT();
  const { data: courses } = useApi<{ items: { id: string; name: string; active: boolean; ethiopianTime: boolean }[] }>('/manage/courses?pageSize=200');
  const { can, me } = useAuth();
  const canChooseTeacher = can('classes', 'delete');
  const { data: teachers } = useApi<{ id: string; name: string }[]>(can('classes', 'create') ? '/manage/classes/teachers' : null);
  const today = toChurchInput(new Date()).slice(0, 10);
  const [v, setV] = useState({
    courseId: existing?.courseId ?? '',
    name: existing?.name ?? '',
    teacherId: existing?.teacherId ?? '',
    assistantId: existing?.assistantId ?? '',
    location: existing?.location ?? '',
    schedule: existing?.schedule ?? [{ day: 2, start: '18:00', end: '19:30' }],
    startsOn: existing?.startsOn?.slice(0, 10) ?? today,
    endsOn: existing?.endsOn?.slice(0, 10) ?? '',
    status: existing?.status ?? 'ACTIVE',
    notes: existing?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((s) => ({ ...s, [k]: val }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setError(null);
    try {
      const body = { ...v, endsOn: v.endsOn || null, teacherId: v.teacherId || undefined, assistantId: v.assistantId || null };
      const saved = await api<ClassDetail>(existing ? `/manage/classes/${existing.id}` : '/manage/classes', { method: existing ? 'PATCH' : 'POST', json: body });
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError && err.issues.length) {
        setErrors(Object.fromEntries(err.issues.map((i) => [i.path.split('.')[0], i.message])));
        setError(t('Please check the highlighted fields.'));
      } else setError(err instanceof Error ? err.message : t('Could not save.'));
    } finally {
      setPending(false);
    }
  }

  const err = (k: string) => errors[k] && <p className="mt-1 text-sm text-red-700">{t(errors[k])}</p>;
  const required = <span className="text-brand-700" aria-hidden>*</span>;
  const optional = <span className="font-normal text-slate-400">{t('(optional)')}</span>;
  return (
    <form onSubmit={submit} className="card overflow-hidden">
      <div className="space-y-5 p-5 sm:p-6">
        <FormAlert error={error} onDismiss={() => setError(null)} />
        <fieldset disabled={pending} className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="c-course">{t('Course')} {required}</label>
            <Select id="c-course" value={v.courseId} onChange={(x) => set('courseId', x)}
              options={[{ value: '', label: courses ? t('Choose a course') : t('Loading…') }, ...(courses?.items ?? []).filter((c) => c.active || c.id === v.courseId).map((c) => ({ value: c.id, label: c.name }))]} />
            {err('courseId')}
            {courses && courses.items.length === 0 && <p className="mt-1 text-xs text-slate-500">{t('No courses yet.')} <Link className="link" to="/manage/courses/new">{t('Create one first')}</Link></p>}
          </div>
          <div>
            <label className="label" htmlFor="c-name">{t('Class name')} {required}</label>
            <input id="c-name" className="input" value={v.name} onChange={(e) => set('name', e.target.value)} placeholder={t('e.g. New believers — Tuesday evening')} required />
            {err('name')}
          </div>
          {canChooseTeacher && (
            <div>
              <label className="label" htmlFor="c-teacher">{t('Teacher')} {required}</label>
              <Select id="c-teacher" value={v.teacherId} onChange={(x) => set('teacherId', x)}
                options={[{ value: '', label: teachers ? t('Choose a pastor or leader') : t('Loading…') }, ...(teachers ?? []).filter((x) => x.id !== v.assistantId).map((x) => ({ value: x.id, label: x.name }))]} />
              {err('teacherId')}
              {teachers && teachers.length === 0 && (
                <p className="mt-1 text-xs text-slate-500">
                  {t('No pastors or leaders yet.')} <Link className="link" to="/manage/users">{t('Add a user with the Pastor or Ministry leader role.')}</Link>
                </p>
              )}
            </div>
          )}
          <div>
            <label className="label" htmlFor="c-assistant">{t('Assistant')} {optional}</label>
            <Select id="c-assistant" value={v.assistantId} onChange={(x) => set('assistantId', x)} options={[{ value: '', label: t('None') }, ...(teachers ?? []).filter((x) => x.id !== (canChooseTeacher ? v.teacherId : existing?.teacherId ?? me?.id)).map((x) => ({ value: x.id, label: x.name }))]} />
            {err('assistantId')}
          </div>
          <div className={canChooseTeacher ? 'sm:col-span-2' : ''}>
            <label className="label" htmlFor="c-location">{t('Where it meets')}</label>
            <input id="c-location" className="input" value={v.location} onChange={(e) => set('location', e.target.value)} placeholder={t('e.g. Room 3, main building')} />
          </div>
          <div className="sm:col-span-2">
            <span className="label">{t('Weekly times')} {required}</span>
            <ScheduleEditor value={v.schedule} onChange={(x) => set('schedule', x)} defaultRoom={v.location} ethiopian={courses?.items.find((c) => c.id === v.courseId)?.ethiopianTime ?? false} />
            <p className="mt-1 text-xs text-slate-500">{t('Use the international clock, in Ethiopia’s time zone. 12:00 in the evening on the Ethiopian clock is 6:00 PM.')}</p>
            {err('schedule')}
          </div>
          <div>
            <label className="label" htmlFor="c-start">{t('First week')}</label>
            <input id="c-start" type="date" className="input" value={v.startsOn} onChange={(e) => set('startsOn', e.target.value)} required />
            {err('startsOn')}
          </div>
          <div>
            <label className="label" htmlFor="c-end">{t('Last week')} {optional}</label>
            <input id="c-end" type="date" className="input" value={v.endsOn} onChange={(e) => set('endsOn', e.target.value)} min={v.startsOn} />
            {err('endsOn')}
            <p className="mt-1 text-xs text-slate-500">{t('Leave empty for an ongoing class: sessions are kept scheduled a few weeks ahead.')}</p>
          </div>
          {existing && (
            <div>
              <label className="label" htmlFor="c-status">{t('Status')}</label>
              <Select id="c-status" value={v.status} onChange={(x) => set('status', x as ClassRow['status'])} options={Object.entries(CLASS_STATUS).map(([value, s]) => ({ value, label: t(s.label) }))} />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="label" htmlFor="c-notes">{t('Notes')}</label>
            <textarea id="c-notes" className="input min-h-20" value={v.notes} onChange={(e) => set('notes', e.target.value)} placeholder={t('Materials, prerequisites, anything the teacher should know')} />
          </div>
        </fieldset>
        {existing && <p className="text-xs text-slate-500">{t('Changing the weekly times or dates replaces upcoming sessions that have not been moved, cancelled or marked.')}</p>}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-4 sm:px-6">
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>{t('Cancel')}</button>}
        <SubmitButton pending={pending} pendingLabel={t('Saving…')} className="btn-primary"><MIcon name="save" size={15} /> {existing ? t('Save class') : t('Create class and schedule sessions')}</SubmitButton>
      </div>
    </form>
  );
}

export function ClassNew() {
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();
  const { t } = useT();
  return (
    <div>
      <PageHeader
        back={{ to: '/manage/classes', label: t('Classes') }}
        title={t('New class')}
        description={can('classes', 'delete')
          ? t('Pick the course, the pastor or leader who will teach it, and the weekly times. Sessions are scheduled for them, and the teacher is notified.')
          : t('Pick the course and the weekly times. All sessions are scheduled for you, and you can cancel or move any of them later.')}
      />
      <div>
      <ClassForm onSaved={(c) => {
        toast.success(t(c.sessions.length === 1 ? 'Class created with {n} session' : 'Class created with {n} sessions', { n: c.sessions.length }));
        navigate(`/manage/classes/${c.id}`, { replace: true });
      }} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------- detail */

type Tab = 'sessions' | 'members' | 'attendance';

export function ClassPage() {
  const { id } = useParams();
  const { t } = useT();
  const { data, error, loading, setData } = useApi<ClassDetail>(`/manage/classes/${id}`);
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => (['sessions', 'members', 'attendance'].includes(searchParams.get('tab') ?? '') ? (searchParams.get('tab') as Tab) : 'sessions'));
  const [editing, setEditing] = useState(false);
  const { can } = useAuth();
  const toast = useToast();
  if (loading && !data) return <ClassSkeleton />;
  if (error || !data) return <ErrorState error={error} />;
  const c = data;
  const canEdit = can('classes', 'update');
  const enrolled = c.members.filter((m) => m.status !== 'DROPPED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ to: '/manage/classes', label: t('Classes') }}
        title={c.name}
        badges={<ClassStatus status={c.status} />}
        description={c.course.name}
        actions={canEdit && !editing && <button type="button" className="btn-secondary" onClick={() => setEditing(true)}><MIcon name="settings" size={15} /> {t('Edit class')}</button>}
      />

      {editing && <ClassForm existing={c} onCancel={() => setEditing(false)} onSaved={(next) => {
        setData(next);
        setEditing(false);
        toast.success(t('Class saved'));
        const told = deliveryText(t, next.delivery);
        if (told) (told.reached ? toast.success : toast.info)(told.text);
      }} />}

      <div className="grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <Tabs<Tab> label={t('Class')} value={tab} onChange={setTab}
            items={[
              { value: 'sessions', label: t('Sessions'), icon: 'events' },
              { value: 'members', label: t('Students'), count: enrolled, icon: 'people' },
              { value: 'attendance', label: t('Attendance'), icon: 'check' },
            ]} />

          {tab === 'sessions' && <SessionsTab c={c} setData={setData} canEdit={canEdit} />}
          {tab === 'members' && <MembersTab c={c} setData={setData} canEdit={canEdit} />}
          {tab === 'attendance' && <AttendanceGrid c={c} />}
        </div>
        <ClassRail c={c} canEdit={canEdit} onStudents={() => setTab('members')} />
      </div>
    </div>
  );
}

/** Beside the tabs: the next session, how far the course is, the facts, and who gets messages. On small screens the next session comes before the tabs and the rest after. */
function ClassRail({ c, canEdit, onStudents }: { c: ClassDetail; canEdit: boolean; onStudents: () => void }) {
  const { t, lang, locale } = useT();
  const r = reach(c);
  const next = c.sessions.find((s) => s.status === 'SCHEDULED' && +new Date(s.endsAt ?? s.startsAt) > Date.now());
  const planned = c.course.sessionCount;
  const eth = c.course.ethiopianTime ? lang : null;
  const facts = [
    { label: t('Weekly time'), value: scheduleText(c.schedule, t, eth) || t('No weekly time') },
    { label: t('Location'), value: c.location || '—' },
    { label: t('Teacher'), value: c.teacher.name },
    ...(c.assistant ? [{ label: t('Assistant'), value: c.assistant.name }] : []),
  ];
  return (
    <aside className="min-w-0 space-y-6 max-xl:contents xl:sticky xl:top-24 xl:h-fit">
      <section className="rounded-xl bg-ink-900 p-5 text-white max-xl:order-first">
        <h2 className="text-sm text-white/70">{t('Next session')}</h2>
        {next ? (
          <>
            <p className="mt-3 text-xl leading-tight font-semibold tracking-tight">{isToday(next.startsAt) ? t('Today') : eth ? `${t(DAYS[churchLocal(next.startsAt).getDay()])}, ${ethiopianDayMonth(next.startsAt, eth)}` : churchLocal(next.startsAt).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <p className="mt-1 text-base text-white/90 tabular-nums">{fmtTime(next.startsAt, next.endsAt, eth)}</p>
            {eth && <p className="mt-3 border-t border-white/15 pt-3 text-sm leading-relaxed text-white/75">{ethiopianDate(next.startsAt, eth)} · {churchLocal(next.startsAt).toLocaleDateString(locale, { dateStyle: 'medium' })}</p>}
            {(next.location ?? c.location) && <p className="mt-2 flex items-center gap-1.5 text-sm text-white/75"><MIcon name="globe" size={14} /> {next.location ?? c.location}</p>}
          </>
        ) : <p className="mt-3 text-white/90">{t('No upcoming sessions.')}</p>}
      </section>

      <div className="space-y-6">
        <section>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <h2 className="font-medium text-ink-900">{t('Sessions held')}</h2>
            <p className="font-semibold text-ink-900 tabular-nums">{c.heldCount}{planned ? ` / ${planned}` : ''}</p>
          </div>
          {!!planned && (
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
              <div className="h-full rounded-full bg-brand-700" style={{ width: `${Math.min(100, (c.heldCount / planned) * 100)}%` }} />
            </div>
          )}
        </section>

        <dl className="divide-y divide-slate-200 border-y border-slate-200 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="flex justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-slate-500">{f.label}</dt>
              <dd className="min-w-0 text-right font-medium break-words text-ink-900 tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {canEdit && (
        <section className="space-y-2 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="flex items-center gap-2 font-medium text-ink-900"><MIcon name="send" size={14} className="text-slate-400" /> {t('Telegram')}</h2>
            {c.telegramEnabled && r.enrolled > 0 && <p className={`font-semibold tabular-nums ${r.connected === r.enrolled ? 'text-emerald-700' : 'text-amber-700'}`}>{r.connected} / {r.enrolled}</p>}
          </div>
          <p className="text-slate-600">
            {!c.telegramEnabled ? t('The Telegram bot is not set up yet, so students are not messaged about changes.')
              : r.enrolled === 0 ? t('No students yet. When you cancel or move a session, enrolled students who have connected Telegram are told.')
              : r.connected === r.enrolled ? t(r.enrolled === 1 ? 'The student has connected Telegram and is told about changes.' : 'All {n} students have connected Telegram and are told about changes.', { n: r.enrolled })
              : t(r.enrolled === 1
                ? '{connected} of {n} student has connected Telegram. Only they are told when a session is cancelled or moved.'
                : '{connected} of {n} students have connected Telegram. Only they are told when a session is cancelled or moved.', { connected: r.connected, n: r.enrolled })}
          </p>
          {c.telegramEnabled && r.connected < r.enrolled && <button type="button" className="font-medium text-brand-700 hover:underline" onClick={onStudents}>{t('Send Telegram links')}</button>}
          {c.telegramEnabled && r.enrolled === 0 && <button type="button" className="font-medium text-brand-700 hover:underline" onClick={onStudents}>{t('Add students')}</button>}
          {c.course.ethiopianTime && <p className="text-slate-600">{t('This course uses the Ethiopian date and time, here and in messages. When you type a time, use the international clock: you will see how people read it.')}</p>}
        </section>
      )}
    </aside>
  );
}

/* --------------------------------------------------------------- sessions */

function SessionsTab({ c, setData, canEdit }: { c: ClassDetail; setData: (d: ClassDetail) => void; canEdit: boolean }) {
  const { t, lang, locale } = useT();
  const eth = c.course.ethiopianTime ? lang : null;
  const r = reach(c);
  const [showPast, setShowPast] = useState(false);
  const [adding, setAdding] = useState(false);
  const [marking, setMarking] = useState<string | null>(null);
  const now = Date.now();
  const upcoming = c.sessions.filter((s) => +new Date(s.startsAt) + 3 * 3600_000 >= now);
  const past = c.sessions.filter((s) => +new Date(s.startsAt) + 3 * 3600_000 < now).reverse();
  const list = showPast ? past : upcoming;
  const months: { key: string; label: string; items: SessionRow[] }[] = [];
  for (const s of list) {
    const local = churchLocal(s.startsAt);
    // Grouped by the months of the calendar in use: "Tahsas 2019" or "January 2027".
    const label = eth ? ethiopianDate(s.startsAt, eth).replace(/\b\d{1,2} /, '') : local.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    const key = label;
    if (months.at(-1)?.key !== key) months.push({ key, label, items: [] });
    months.at(-1)!.items.push(s);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label={t('Sessions')} value={showPast ? 'past' : 'upcoming'} onChange={(v) => setShowPast(v === 'past')}
          options={[{ value: 'upcoming', label: t('Upcoming ({n})', { n: upcoming.length }) }, { value: 'past', label: t('Past ({n})', { n: past.length }) }]} />
        {canEdit && !adding && <button type="button" className="btn-secondary !py-2" onClick={() => setAdding(true)}><MIcon name="plus" size={14} /> {t('Extra session')}</button>}
      </div>
      {adding && <AddSession c={c} onDone={(d) => { if (d) setData(d); setAdding(false); }} />}
      {marking && <AttendanceSheet c={c} session={c.sessions.find((s) => s.id === marking)!} onDone={(d) => { if (d) setData(d); setMarking(null); }} />}
      {list.length === 0 ? (
        <div className="card">
          <EmptyState compact icon="events" title={showPast ? t('No past sessions yet.') : t('No upcoming sessions.')} />
        </div>
      ) : (
        <div className="space-y-6">
          {months.map((m) => (
            <section key={m.key}>
              <h3 className="border-b border-slate-200 pb-2 text-sm font-medium text-slate-500">{m.label}</h3>
              <ul className="divide-y divide-slate-200">
                {m.items.map((s) => <SessionItem key={s.id} s={s} reachable={r} classRoom={c.location} ethiopian={c.course.ethiopianTime} canEdit={canEdit} setData={setData} onMark={() => setMarking(s.id)} />)}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function SessionItem({ s, canEdit, setData, onMark, reachable, classRoom, ethiopian }: { s: SessionRow; canEdit: boolean; setData: (d: ClassDetail) => void; onMark: () => void; reachable: { enrolled: number; connected: number }; classRoom: string | null; ethiopian: boolean }) {
  const { t, lang, locale } = useT();
  const [mode, setMode] = useState<'idle' | 'cancel' | 'move' | 'room'>('idle');
  const [room, setRoom] = useState(s.location ?? '');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState(toChurchInput(s.startsAt));
  const [notify, setNotify] = useState(true);
  const action = useAction();
  const toast = useToast();
  const cancelled = s.status === 'CANCELLED';
  const eth = ethiopian ? lang : null;
  const markable = !cancelled && +new Date(s.startsAt) < Date.now() + 12 * 3600_000;

  const change = (act: 'cancel' | 'reschedule' | 'restore' | 'room') =>
    action.run(act, async () => {
      const d = await api<ClassDetail>(`/manage/classes/sessions/${s.id}`, {
        method: 'PATCH',
        json: {
          action: act,
          note: note || undefined,
          startsAt: act === 'reschedule' ? fromChurchInput(when) : undefined,
          // Moving can also change the room; an empty room means the class's usual place.
          location: act === 'room' || (act === 'reschedule' && room !== (s.location ?? '')) ? room.trim() || null : undefined,
          notify,
        },
      });
      setData(d);
      setMode('idle');
      setNote('');
      toast.success(act === 'cancel' ? t('Session cancelled') : act === 'reschedule' ? t('Session moved') : act === 'room' ? t('Room changed') : t('Session restored'));
      const told = notify ? deliveryText(t, d.delivery) : null;
      if (told) (told.reached ? toast.success : toast.info)(told.text);
    });

  const small = '!px-2.5 !py-1.5 text-[0.8125rem]';
  return (
    <li>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
        <DateBlock iso={s.startsAt} eth={eth} muted={cancelled} highlight={isToday(s.startsAt) && !cancelled} />
        <div className="min-w-0 flex-1">
          <p className={`font-semibold tabular-nums ${cancelled ? 'text-slate-400 line-through' : 'text-ink-900'}`}>
            {t(DAYS[churchLocal(s.startsAt).getDay()])}, {fmtTime(s.startsAt, s.endsAt, eth)}
            {isToday(s.startsAt) && !cancelled && <span className="ml-2 inline-flex"><Badge tone="brand" dot={false}>{t('Today')}</Badge></span>}
          </p>
          {eth && <p className="mt-0.5 text-sm text-slate-500 tabular-nums">{churchLocal(s.startsAt).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <SessionBadges s={s} eth={eth} />
            {s.topic && <span>{t('Topic: {topic}', { topic: s.topic })}</span>}
            {s.location && s.location !== classRoom && <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-700 ring-1 ring-sky-200"><MIcon name="globe" size={11} /> {s.location}</span>}
            {s.note && <span className="italic">“{s.note}”</span>}
            {s.status === 'HELD' && <span className="tabular-nums">{t('{n} present', { n: s._count?.attendance ?? 0 })}</span>}
          </div>
        </div>
        {canEdit && mode === 'idle' && (
          <div className="flex flex-wrap gap-1.5 max-sm:w-full max-sm:pl-16">
            {markable && <button type="button" className={`btn-secondary ${small}`} onClick={onMark}><MIcon name="check" size={13} /> {s.status === 'HELD' ? t('Edit attendance') : t('Take attendance')}</button>}
            {!cancelled && s.status !== 'HELD' && (
              <>
                <button type="button" className={`btn ${small} bg-slate-100 text-slate-700 hover:bg-slate-200`} onClick={() => setMode('move')}><MIcon name="clock" size={13} /> {t('Move')}</button>
                <button type="button" className={`btn ${small} bg-slate-100 text-slate-700 hover:bg-slate-200`} onClick={() => { setRoom(s.location ?? ''); setMode('room'); }}><MIcon name="globe" size={13} /> {t('Room')}</button>
                <button type="button" className={`btn ${small} bg-slate-100 text-slate-700 hover:bg-red-100 hover:text-red-700`} onClick={() => setMode('cancel')}><MIcon name="x" size={13} /> {t('Cancel')}</button>
              </>
            )}
            {cancelled && (
              <SubmitButton type="button" className={`btn ${small} bg-slate-100 text-slate-700 hover:bg-slate-200`} pending={action.pending === 'restore'} pendingLabel={t('Restoring…')} onClick={() => void change('restore')}>
                <MIcon name="refresh" size={13} /> {t('Restore')}
              </SubmitButton>
            )}
          </div>
        )}
      </div>
      {mode !== 'idle' && (
        <div className="mb-4 rounded-xl bg-slate-50 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {mode === 'move' && (
              <div>
                <label className="label" htmlFor={`mv-${s.id}`}>{t('New date and time')} <span className="font-normal text-slate-400">{t('(Ethiopia’s time zone)')}</span></label>
                <input id={`mv-${s.id}`} type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} required />
                {ethiopian && when && <EthiopianHint label={t('People will read:')}>{ethiopianWhen(fromChurchInput(when)!, null, lang)}</EthiopianHint>}
              </div>
            )}
            {(mode === 'move' || mode === 'room') && (
              <div>
                <label className="label" htmlFor={`rm-${s.id}`}>{mode === 'room' ? t('Meets in') : t('Room')} <span className="font-normal text-slate-400">{classRoom ? t('(empty = {room})', { room: classRoom }) : t('(optional)')}</span></label>
                <input id={`rm-${s.id}`} className="input" value={room} onChange={(e) => setRoom(e.target.value)} maxLength={200} placeholder={classRoom ?? t('e.g. Main hall')} />
              </div>
            )}
            <div className={mode === 'cancel' || mode === 'move' ? 'sm:col-span-2' : ''}>
              <label className="label" htmlFor={`nt-${s.id}`}>{mode === 'cancel' ? t('Reason') : t('Message')} <span className="font-normal text-slate-400">{t('(sent to students)')}</span></label>
              <input id={`nt-${s.id}`} className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
                placeholder={mode === 'cancel' ? t('e.g. The teacher is travelling. We continue next week.') : mode === 'room' ? t('e.g. Room 3 is being painted this week.') : t('e.g. Moved because of the church conference.')} />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600">
              <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> {t('Tell students on Telegram')}
              <span className="text-xs text-slate-400 tabular-nums">{t('({connected} of {n} connected)', { connected: reachable.connected, n: reachable.enrolled })}</span>
            </label>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => setMode('idle')}>{t('Back')}</button>
              <SubmitButton type="button" className={mode === 'cancel' ? 'btn-danger !px-4 !py-2' : 'btn-primary !px-4 !py-2'}
                pending={!!action.pending} pendingLabel={t('Saving…')} onClick={() => void change(mode === 'cancel' ? 'cancel' : mode === 'room' ? 'room' : 'reschedule')}>
                {mode === 'cancel' ? t('Cancel session') : mode === 'room' ? t('Change room') : t('Move session')}
              </SubmitButton>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

function AddSession({ c, onDone }: { c: ClassDetail; onDone: (d?: ClassDetail) => void }) {
  const { t, lang } = useT();
  const [when, setWhen] = useState('');
  const [topic, setTopic] = useState('');
  const action = useAction();
  const toast = useToast();
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
        <h3 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t('Extra session')}</h3>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
        <div><label className="label" htmlFor="ex-when">{t('Date and time')} <span className="font-normal text-slate-400">{t('(Ethiopia’s time zone)')}</span></label><input id="ex-when" type="datetime-local" className="input" value={when} onChange={(e) => setWhen(e.target.value)} />
          {c.course.ethiopianTime && when && <EthiopianHint label={t('People will read:')}>{ethiopianWhen(fromChurchInput(when)!, null, lang)}</EthiopianHint>}</div>
        <div><label className="label" htmlFor="ex-topic">{t('Topic')} <span className="font-normal text-slate-400">{t('(optional)')}</span></label><input id="ex-topic" className="input" value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
      </div>
      <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
        <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => onDone()}>{t('Cancel')}</button>
        <SubmitButton type="button" className="btn-primary !px-4 !py-2" pending={!!action.pending} pendingLabel={t('Adding…')} disabled={!when}
          onClick={() => void action.run('add', async () => {
            const d = await api<ClassDetail>(`/manage/classes/${c.id}/sessions`, { method: 'POST', json: { startsAt: fromChurchInput(when), topic: topic || undefined } });
            onDone(d);
            const told = deliveryText(t, d.delivery);
            if (told) (told.reached ? toast.success : toast.info)(told.text);
          }, t('Session added'))}>
          {t('Add session')}
        </SubmitButton>
      </div>
    </div>
  );
}

const ATTENDANCE_OPTS = [
  { v: 'PRESENT', l: 'Present', c: 'peer-checked:bg-emerald-600 peer-checked:border-emerald-600' },
  { v: 'ABSENT', l: 'Absent', c: 'peer-checked:bg-red-600 peer-checked:border-red-600' },
  { v: 'EXCUSED', l: 'Excused', c: 'peer-checked:bg-amber-500 peer-checked:border-amber-500' },
] as const;

function AttendanceSheet({ c, session, onDone }: { c: ClassDetail; session: SessionRow; onDone: (d?: ClassDetail) => void }) {
  const { t, lang, locale } = useT();
  const eth = c.course.ethiopianTime ? lang : null;
  const people = c.members.filter((m) => m.status !== 'DROPPED');
  const existing = new Map(c.attendance.filter((a) => a.sessionId === session.id).map((a) => [a.personId, a.status]));
  const [marks, setMarks] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'EXCUSED'>>(() =>
    Object.fromEntries(people.map((m) => [m.personId, existing.get(m.personId) ?? 'PRESENT'])),
  );
  const action = useAction();
  const present = Object.values(marks).filter((v) => v === 'PRESENT').length;

  return (
    <div className="card overflow-hidden border-brand-700/30 ring-1 ring-brand-700/20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t('Attendance · {when}', { when: `${fmtDay(session.startsAt, t, locale, eth)}, ${fmtTime(session.startsAt, null, eth)}` })}</h3>
          <p className="text-xs text-slate-500 tabular-nums">{t('{present} of {n} present', { present, n: people.length })}</p>
        </div>
        <button type="button" className="btn-row" onClick={() => setMarks(Object.fromEntries(people.map((m) => [m.personId, 'PRESENT'])))}>{t('All present')}</button>
      </div>
      {people.length === 0 ? <EmptyState compact icon="people" title={t('Add students first.')} /> : (
        <ul className="divide-y divide-slate-100">
          {people.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5 sm:px-5">
              <Avatar name={m.person.fullName} size="sm" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-900">{m.person.fullName}</span>
              <div className="flex gap-1" role="radiogroup" aria-label={t('Attendance for {name}', { name: m.person.fullName })}>
                {ATTENDANCE_OPTS.map((o) => (
                  <label key={o.v} className="cursor-pointer">
                    <input type="radio" className="peer sr-only" name={`att-${m.personId}`} checked={marks[m.personId] === o.v} onChange={() => setMarks((s) => ({ ...s, [m.personId]: o.v }))} />
                    <span className={`inline-flex rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 ${o.c}`}>{t(o.l)}</span>
                  </label>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:px-5">
        <button type="button" className="btn-secondary !px-4 !py-2" onClick={() => onDone()}>{t('Close')}</button>
        <SubmitButton type="button" className="btn-primary !px-4 !py-2" pending={!!action.pending} pendingLabel={t('Saving…')} disabled={!people.length}
          onClick={() => void action.run('save', async () => onDone(await api<ClassDetail>(`/manage/classes/sessions/${session.id}/attendance`, { method: 'PUT', json: { records: Object.entries(marks).map(([personId, status]) => ({ personId, status })) } })), t('Attendance saved'))}>
          {t('Save attendance')}
        </SubmitButton>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- members */

function MembersTab({ c, setData, canEdit }: { c: ClassDetail; setData: (d: ClassDetail) => void; canEdit: boolean }) {
  const { t } = useT();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [linkFor, setLinkFor] = useState<string | null>(null);
  const action = useAction();
  const { can } = useAuth();
  const canRegister = can('people', 'create');
  useEffect(() => { const x = setTimeout(() => setDebounced(q.trim()), 250); return () => clearTimeout(x); }, [q]);
  const { data: found } = useApi<{ id: string; fullName: string; phone: string | null; stage: string }[]>(canEdit && debounced.length >= 2 ? `/manage/people/lookup?q=${encodeURIComponent(debounced)}` : null);
  const inClass = new Set(c.members.map((m) => m.personId));
  const target = c.course.passCount ?? null;

  const add = (personId: string, label: string) => action.run('add', async () => { setData(await api<ClassDetail>(`/manage/classes/${c.id}/members`, { method: 'POST', json: { personId } })); setQ(''); }, t('{name} added', { name: label }));
  const setStatus = (m: Member, status: Member['status']) => action.run(m.id, async () => setData(await api<ClassDetail>(`/manage/classes/${c.id}/members/${m.id}`, { method: 'PATCH', json: { status } })));

  return (
    <div className="flex flex-col gap-5">
      <div className="card min-w-0 overflow-hidden">
        {c.members.length === 0 ? (
          <EmptyState icon="people" title={t('No students yet.')} text={canEdit ? t('Students are chosen from the people register. Search by name or phone number.') : undefined} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {c.members.map((m) => (
              <li key={m.id} className={`px-4 py-3 sm:px-5 ${m.status === 'DROPPED' ? 'opacity-60' : ''}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={m.person.fullName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink-900">{m.person.fullName}</p>
                    <p className="flex flex-wrap gap-x-3 text-xs text-slate-500">
                      {m.person.phone ? <a className="tabular-nums hover:text-brand-700" href={`tel:${m.person.phone.replace(/\s+/g, '')}`}>{m.person.phone}</a> : <span>{t('No phone')}</span>}
                      <span>{stageLabel(t, m.person.stage)}</span>
                      <span className={m.person.telegram ? 'text-sky-600' : ''}>{m.person.telegram ? t('Telegram ✓') : t('No Telegram')}</span>
                    </p>
                  </div>
                  <span className={`rounded-md px-2 py-1 text-xs font-semibold tabular-nums ${target && m.attended >= target ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`} title={t('Sessions attended')}>
                    {t('{attended}/{held} attended', { attended: m.attended, held: c.heldCount })}
                  </span>
                  {canEdit && (
                    <div className="flex items-center gap-1.5 max-sm:w-full max-sm:pl-11">
                      {action.pending === m.id && <Spinner className="h-3.5 w-3.5" />}
                      <Select className={`!w-36 ${TOOLBAR_SELECT}`} aria-label={t('Enrolment')} value={m.status} onChange={(v) => void setStatus(m, v as Member['status'])}
                        options={[{ value: 'ENROLLED', label: t('Enrolled') }, { value: 'COMPLETED', label: t('Completed') }, { value: 'DROPPED', label: t('Dropped out') }]} />
                      {!m.person.telegram && c.telegramEnabled && (
                        <button type="button" className="rounded-md p-2 text-slate-400 hover:bg-sky-50 hover:text-sky-600" aria-label={t('Telegram link')} title={t('Create a Telegram link')} onClick={() => setLinkFor(linkFor === m.id ? null : m.id)}><MIcon name="send" size={15} /></button>
                      )}
                    </div>
                  )}
                </div>
                {linkFor === m.id && <div className="mt-3 sm:pl-11"><TelegramLinkCard compact endpoint={`/manage/classes/${c.id}/members/${m.id}/telegram-link`} connected={false} name={m.person.fullName} /></div>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {canEdit && (
        <aside className="card order-first min-w-0">
          <div className="px-5 pt-4">
            <h3 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t('Add a student')}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{t('Students are chosen from the people register. Search by name or phone number.')}</p>
          </div>
          <div className="space-y-4 p-5">
            <input className="input-search" placeholder={t('Search by name or phone…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search the people register')} />
            {debounced.length >= 2 && (
              <ul className="max-h-72 space-y-1 overflow-y-auto">
                {(found ?? []).map((p) => (
                  <li key={p.id}>
                    <button type="button" disabled={inClass.has(p.id) || !!action.pending} onClick={() => void add(p.id, p.fullName)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 disabled:opacity-50">
                      <Avatar name={p.fullName} size="sm" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink-900">{p.fullName}</span><span className="block truncate text-xs text-slate-500">{p.phone ?? t('No phone')} · {stageLabel(t, p.stage)}</span></span>
                      <span className="shrink-0 text-xs font-semibold text-brand-700">{inClass.has(p.id) ? t('In class') : t('Add')}</span>
                    </button>
                  </li>
                ))}
                {found && found.length === 0 && <li className="px-2 py-3 text-sm text-slate-500">{t('No one in the register matches “{q}”.', { q: debounced })}</li>}
              </ul>
            )}
            <div className="border-t border-slate-100 pt-4">
              {canRegister ? (
                <>
                  <p className="text-xs text-slate-500">{t('Not in the register yet? Register them first. Once saved, they are added to this class and you come back here.')}</p>
                  <Link to={`/manage/people/new?class=${c.id}`} className="btn-secondary mt-3 w-full !py-2"><MIcon name="userPlus" size={15} /> {t('Register a new person')}</Link>
                </>
              ) : (
                <p className="text-xs text-slate-500">{t('Not in the register yet? Ask the church office or a pastor to register them, then add them here.')}</p>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

function AttendanceGrid({ c }: { c: ClassDetail }) {
  const { t, lang, locale } = useT();
  const held = c.sessions.filter((s) => s.status === 'HELD');
  const marks = new Map(c.attendance.map((a) => [`${a.sessionId}:${a.personId}`, a.status]));
  const people = c.members.filter((m) => m.status !== 'DROPPED');
  if (!held.length) {
    return (
      <div className="card">
        <EmptyState icon="check" title={t('No sessions have been held yet.')} text={t('Take attendance from the Sessions tab.')} />
      </div>
    );
  }
  const sym = {
    PRESENT: <span className="text-emerald-600" title={t('Present')}>●</span>,
    ABSENT: <span className="text-red-500" title={t('Absent')}>○</span>,
    EXCUSED: <span className="text-amber-500" title={t('Excused')}>◐</span>,
  } as const;
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 px-4 py-2.5 text-left">{t('Student')}</th>
              {held.map((s) => <th key={s.id} className="px-2 py-2.5 text-center tabular-nums">{c.course.ethiopianTime ? ethiopianDayMonth(s.startsAt, lang) : churchLocal(s.startsAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</th>)}
              <th className="px-4 py-2.5 text-right">{t('Total')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {people.map((m) => (
              <tr key={m.id}>
                <td className="sticky left-0 max-w-[10rem] truncate bg-white px-4 py-2.5 font-medium text-ink-900 sm:max-w-none">{m.person.fullName}</td>
                {held.map((s) => {
                  const v = marks.get(`${s.id}:${m.personId}`);
                  return <td key={s.id} className="px-2 py-2.5 text-center text-base">{v ? sym[v] : <span className="text-slate-300">–</span>}</td>;
                })}
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{m.attended}/{held.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
        <span><span className="text-emerald-600">●</span> {t('Present')}</span>
        <span><span className="text-red-500">○</span> {t('Absent')}</span>
        <span><span className="text-amber-500">◐</span> {t('Excused')}</span>
      </p>
    </div>
  );
}
