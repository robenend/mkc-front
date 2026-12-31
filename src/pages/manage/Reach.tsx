import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ErrorState } from '../../components/ui';
import { useApi } from '../../lib/api';
import { LANGUAGES, useT } from '../../lib/i18n';
import { Segmented } from './Classes';
import { EmptyState, PageHeader, Panel, StatCard, StatRow } from './kit';
import { StatsSkeleton, TableSkeleton } from './skeletons';

interface Totals { people: number; views: number; plays: number; reads: number; app: number }
interface Row extends Totals { entity: string; id: string; title: string }
interface Data {
  days: number; since: string | null; now: Totals; before: Totals; langs: { lang: string; people: number }[];
  perDay: { day: string; people: number }[]; content: Row[]; pages: (Totals & { id: string })[]; lessons: { done: number; students: number };
}

const KINDS: Record<string, { label: string; path: string }> = {
  Sermon: { label: 'Sermons', path: 'sermons' }, NewsPost: { label: 'News', path: 'news' }, Event: { label: 'Events', path: 'events' },
  Ministry: { label: 'Ministries', path: 'ministries' }, Campaign: { label: 'Campaigns', path: 'campaigns' },
};
const PAGES: Record<string, string> = {
  home: 'Home', about: 'About', leadership: 'Leadership', ministries: 'Ministries', sermons: 'Sermons', events: 'Events', news: 'News',
  giving: 'Giving', contact: 'Contact', prayer: 'Prayer', join: 'Membership', privacy: 'Privacy', app: 'Telegram app',
};
const share = (part: number, of: number) => (of ? Math.round((part / of) * 100) : 0);

/** How many people the website and the Telegram app reach, and what they open. */
export default function Reach() {
  const { t, locale } = useT();
  const [params, setParams] = useSearchParams();
  const days = ['7', '30', '90'].includes(params.get('days') ?? '') ? params.get('days')! : '30';
  const [kind, setKind] = useState('');
  const { data, error, loading, reload } = useApi<Data>(`/manage/reach?days=${days}`);
  const n = (x: number) => x.toLocaleString(locale === 'en-GB' ? 'en-GB' : 'en-US');
  /** Against the same number of days before; nothing to compare with until counting covers them. */
  const change = (key: keyof Totals) => {
    // Only once every day of the earlier period was counted: part of one would make growth look larger than it is.
    const start = data && new Date(+new Date(`${data.perDay[0].day}T00:00:00Z`) - data.days * 86400_000).toISOString().slice(0, 10);
    if (!data?.before[key] || !data.since || data.since > start!) return t('No earlier days to compare with yet');
    const p = Math.round(((data.now[key] - data.before[key]) / data.before[key]) * 100);
    return p === 0 ? t('Same as the {n} days before', { n: days }) : t(p > 0 ? '{p}% more than the {n} days before' : '{p}% fewer than the {n} days before', { p: Math.abs(p), n: days });
  };
  const rows = data?.content.filter((r) => !kind || r.entity === kind) ?? [];
  return (
    <div className="space-y-6">
      <PageHeader title={t('Reach')} description={t('How many people open your website and Telegram app, and what they watch and read. Visits are counted without names, and signed-in staff are left out.')} />
      <Segmented label={t('Period')} value={days} onChange={(v) => setParams({ days: v }, { replace: true })} options={['7', '30', '90'].map((d) => ({ value: d, label: t('Last {n} days', { n: d }) }))} />
      {loading && !data ? <><StatsSkeleton /><TableSkeleton columns={5} /></> : error || !data ? <ErrorState error={error} onRetry={reload} /> : !data.since ? (
        <div className="card"><EmptyState icon="eye" title={t('No visits counted yet')} text={t('Counting starts when the new website is online. Come back tomorrow for the first numbers.')} /></div>
      ) : (
        <>
          <StatRow>
            <StatCard icon="people" label={t('People reached')} value={n(data.now.people)} hint={change('people')} />
            <StatCard icon="eye" label={t('Times opened')} value={n(data.now.views)} hint={t('Sermons, news, events and other items')} />
            <StatCard icon="video" label={t('Videos and audio started')} value={n(data.now.plays)} hint={change('plays')} />
            <StatCard icon="send" label={t('In the Telegram app')} value={n(data.now.app)} hint={t('{n}% of the people reached', { n: share(data.now.app, data.now.people) })} />
          </StatRow>
          <Panel title={t('People each day')} description={t('Someone who comes back the same day counts once.')}><DayChart data={data.perDay} /></Panel>
          <Panel flush title={t('What people open')} description={t('“Stayed” means at least 30 seconds.')}>
            <div className="px-5 pb-4"><Segmented label={t('Kind')} value={kind} onChange={setKind} options={[{ value: '', label: t('All') }, ...Object.entries(KINDS).map(([value, k]) => ({ value, label: t(k.label) }))]} /></div>
            {rows.length === 0 ? <EmptyState compact icon="eye" title={t('Nothing opened in this period')} /> : (
              <div className="overflow-x-auto border-t border-slate-200">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead><tr className="border-b border-slate-200 text-left text-slate-500">
                    <th scope="col" className="px-5 py-2.5 font-medium">{t('Title')}</th>
                    {['People', 'Opened', 'Played', 'Stayed', 'In the app'].map((h) => <th key={h} scope="col" className="px-3 py-2.5 text-right font-medium last:pr-5">{t(h)}</th>)}
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.slice(0, 50).map((r) => (
                      <tr key={r.entity + r.id}>
                        <td className="max-w-80 px-5 py-3"><Link to={`/manage/${KINDS[r.entity].path}/${r.id}`} className="block truncate font-semibold text-ink-900 hover:text-brand-700">{r.title}</Link><span className="text-xs text-slate-500">{t(KINDS[r.entity].label)}</span></td>
                        <td className="px-3 py-3 text-right font-semibold text-ink-900 tabular-nums">{n(r.people)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{n(r.views)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{r.entity === 'Sermon' ? `${n(r.plays)} (${share(r.plays, r.people)}%)` : '–'}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{n(r.reads)} ({share(r.reads, r.people)}%)</td>
                        <td className="px-3 py-3 pr-5 text-right tabular-nums">{n(r.app)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title={t('Pages')}><Ranking rows={data.pages.slice(0, 8).map((p) => ({ label: t(PAGES[p.id] ?? p.id), value: p.people }))} /></Panel>
            <Panel title={t('Languages')} description={t('What people read in')}><Ranking rows={data.langs.map((l) => ({ label: LANGUAGES.find((x) => x.code === l.lang)?.name ?? l.lang, value: l.people }))} /></Panel>
            <Panel title={t('Self-paced classes')}>
              <dl className="space-y-4">
                <div><dd className="text-2xl font-semibold text-ink-900 tabular-nums">{n(data.lessons.students)}</dd><dt className="text-sm text-slate-500">{t('students active')}</dt></div>
                <div><dd className="text-2xl font-semibold text-ink-900 tabular-nums">{n(data.lessons.done)}</dd><dt className="text-sm text-slate-500">{t('lessons and quizzes finished')}</dt></div>
              </dl>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function Ranking({ rows }: { rows: { label: string; value: number }[] }) {
  const { t } = useT();
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-slate-500">{t('Nothing opened in this period')}</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <span className="flex justify-between gap-3"><span className="truncate text-ink-900">{r.label}</span><span className="font-semibold text-ink-900 tabular-nums">{r.value}</span></span>
          <span aria-hidden className="mt-1 block h-1.5 rounded-r-[4px] bg-[#2458a8]" style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }} />
        </li>
      ))}
    </ul>
  );
}

/** A round number at or above the highest day, that divides into whole steps. */
const ceiling = (max: number) => { const unit = 10 ** Math.floor(Math.log10(Math.max(1, max))); return Math.max(4, [1, 2, 4, 6, 8, 10].map((k) => k * unit).find((x) => x >= max)!); };

/** One column a day. The exact number shows on hover, on tap and with the arrow keys. */
function DayChart({ data }: { data: Data['perDay'] }) {
  const { t, locale } = useT();
  const [at, setAt] = useState<number | null>(null);
  const top = ceiling(Math.max(...data.map((d) => d.people)));
  const date = (iso: string, long = false) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
  const every = Math.ceil(data.length / 6);
  const chosen = at === null ? null : data[at];
  const pick = (x: number, box: DOMRect) => setAt(Math.max(0, Math.min(data.length - 1, Math.floor(((x - box.left) / box.width) * data.length))));
  return (
    <figure>
      <div className="flex gap-3">
        <div aria-hidden className="flex h-52 flex-col justify-between text-right text-xs leading-none text-slate-500 tabular-nums">{[top, top / 2, 0].map((v) => <span key={v} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">{v.toLocaleString('en-US')}</span>)}</div>
        <div className="min-w-0 flex-1">
          <div role="slider" tabIndex={0} aria-label={t('People each day')} aria-valuemin={0} aria-valuemax={data.length - 1} aria-valuenow={at ?? data.length - 1}
            aria-valuetext={(() => { const d = chosen ?? data[data.length - 1]; return `${date(d.day, true)}: ${t(d.people === 1 ? '{n} person' : '{n} people', { n: d.people })}`; })()}
            onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())} onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(null); }} onBlur={() => setAt(null)}
            onKeyDown={(e) => { const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (step) { e.preventDefault(); setAt((x) => Math.max(0, Math.min(data.length - 1, (x ?? data.length - 1) + (x === null ? 0 : step)))); } }}
            className="relative flex h-52 items-end border-b border-slate-300">
            {[0, 50].map((y) => <span key={y} aria-hidden className="absolute inset-x-0 h-px bg-slate-200" style={{ top: `${y}%` }} />)}
            {data.map((d, i) => (
              <span key={d.day} aria-hidden className="relative flex h-full min-w-0 flex-1 items-end justify-center px-px">
                {d.people > 0 && <span className={`w-full max-w-6 rounded-t-[4px] transition-colors ${at === null || at === i ? 'bg-[#2458a8]' : 'bg-[#2458a8]/40'}`} style={{ height: `${Math.max(1.5, (d.people / top) * 100)}%` }} />}
              </span>
            ))}
            {chosen && at !== null && (
              <span className="pointer-events-none absolute -top-2 z-10 -translate-y-full rounded-lg bg-ink-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-lg" style={at < data.length / 2 ? { left: `${(at / data.length) * 100}%` } : { right: `${((data.length - 1 - at) / data.length) * 100}%` }}>
                <span className="block text-sm font-semibold">{t(chosen.people === 1 ? '{n} person' : '{n} people', { n: chosen.people })}</span><span className="text-white/75">{date(chosen.day, true)}</span>
              </span>
            )}
          </div>
          <div aria-hidden className="mt-2 flex text-xs text-slate-500">{data.map((d, i) => <span key={d.day} className="relative h-4 min-w-0 flex-1">{i % every === 0 && <span className="absolute left-0 whitespace-nowrap">{date(d.day)}</span>}</span>)}</div>
        </div>
      </div>
    </figure>
  );
}

/** People reached by one item since counting began, for the content lists. */
export function ReachCell({ entity, id }: { entity: string; id: string }) {
  const { t } = useT();
  const { data } = useApi<Record<string, { people: number; views: number }>>(`/manage/reach/totals?entity=${entity}`);
  const r = data?.[id];
  if (!data) return <span className="text-slate-300">…</span>;
  return r ? <span title={t('Opened {n} times', { n: r.views })}>{r.people}</span> : <span className="text-slate-400">0</span>;
}
