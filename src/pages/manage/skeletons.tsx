import { ReactNode } from 'react';
import { useI18n } from '../../lib/i18n';

/**
 * Loading outlines for the management pages. Each repeats the grid, padding and row heights of the content it
 * stands in for (kit.tsx, DataTable.tsx and the pages), so nothing moves when the content arrives.
 * Part of the main bundle through ShellSkeleton: do not import other management code here.
 */

const Bar = ({ className }: { className: string }) => <span className={`skeleton block max-w-full rounded-full ${className}`} />;
/** A bar centred in the height of the text line it stands for. */
const Line = ({ box = 'h-5', className }: { box?: string; className: string }) => <span className={`flex items-center ${box}`}><Bar className={className} /></span>;
const Block = ({ className }: { className: string }) => <span className={`skeleton block shrink-0 ${className}`} />;
const many = (n: number, item: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => item(i));
/** Different line lengths, so the rows do not look stamped. */
const WIDTHS = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3', 'w-5/12', 'w-7/12'];
const width = (i: number) => WIDTHS[i % WIDTHS.length]!;

/** Tells screen readers that content is loading. The label takes no space, so the page grids are not disturbed. */
function Outline({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useI18n();
  return (
    <div aria-busy="true" className={className}>
      <span role="status" className="sr-only">{t('loading')}</span>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------- shared parts */

/** Page title, description and button, for places where the real header is not there yet. */
function Header({ action = true, lines = 1, title = 'w-44', children }: { action?: boolean; lines?: number; title?: string; children?: ReactNode }) {
  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <Line box="h-[2.125rem]" className={`h-6 ${title}`} />
          <div className="mt-1.5 max-w-3xl"><DescriptionLines lines={lines} /></div>
        </div>
        {action && <Block className="h-9 w-32 rounded-lg sm:mt-0.5" />}
      </div>
      {children}
    </header>
  );
}

/** Text lines under a page title. Made of spans, so it can stand inside the description paragraph. */
export function DescriptionLines({ lines = 1 }: { lines?: number }) {
  return <>{many(lines, (i) => <Line key={i} className={`h-3 ${i === lines - 1 ? 'w-72' : 'w-full'}`} />)}</>;
}

const Filter = ({ className }: { className: string }) => <Block className={`h-9 max-w-full rounded-lg ${className}`} />;

/** First column of a list row: picture or initials, then one or two lines. */
function Lead({ i, mark, sub = true }: { i: number; mark?: 'tile' | 'avatar'; sub?: boolean }) {
  return (
    <div className="flex h-10 min-w-0 items-center gap-3">
      {mark && <Block className={`h-10 w-10 ${mark === 'tile' ? 'rounded-lg' : 'rounded-full'}`} />}
      <div className="min-w-0 flex-1">
        <Line className={`h-3.5 ${width(i)}`} />
        {sub && <Line box="mt-0.5 h-4" className={`h-2.5 ${width(i + 3)}`} />}
      </div>
    </div>
  );
}

export type TableShape = { columns?: number; mark?: 'tile' | 'avatar'; sub?: boolean; search?: boolean; filter?: boolean; dates?: boolean; chooser?: boolean; rows?: number };

/** Search, filter and column button over a table (DataTable). */
export function TableSkeleton({ columns = 4, mark, sub = !!mark, search = false, filter = false, dates = false, chooser = search, rows = 6 }: TableShape) {
  // On phones the real table scrolls sideways: only its first columns are in view.
  const cols = many(columns - 1, (c) => c);
  const cell = (c: unknown) => (c as number) > 0 ? 'hidden flex-1 md:block' : 'flex-1';
  return (
    <Outline>
      {(search || chooser) && (
        <div className="flex flex-wrap items-center gap-3 pb-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            {search && <Filter className="w-full sm:w-72" />}
            {filter && <Filter className="w-full sm:w-[26rem]" />}
            {dates && <Filter className="w-full sm:w-80" />}
          </div>
          {chooser && <Filter className="ml-auto w-24" />}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="flex h-10 items-center gap-8 border-b border-slate-200 bg-slate-50 px-5">
          <div className="flex-[2.5]"><Bar className="h-2.5 w-16" /></div>
          {cols.map((c) => <div key={c as number} className={cell(c)}><Bar className="h-2.5 w-14" /></div>)}
        </div>
        <div className="divide-y divide-slate-100">
          {many(rows, (i) => (
            <div key={i} className="flex h-[4.28rem] items-center gap-8 px-5">
              <div className="min-w-0 flex-[2.5]"><Lead i={i} mark={mark} sub={sub} /></div>
              {cols.map((c) => (
                <div key={c as number} className={cell(c)}>
                  {c === columns - 2 ? <Block className="h-5 w-20 max-w-full rounded-md" /> : <Bar className={`h-3 ${(i + (c as number)) % 2 ? 'w-3/5' : 'w-4/5'}`} />}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </Outline>
  );
}

/** Summary figures in one divided strip (StatRow). */
export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
      {many(count, (i) => (
        <div key={i} className="min-w-0 bg-white p-4 sm:p-5">
          <Line className="h-3 w-24" />
          <Line box="mt-3 h-8" className={`h-7 ${count === 1 ? 'w-40' : 'w-12'}`} />
          <Line box="mt-2.5 h-5" className="h-2.5 w-36" />
        </div>
      ))}
    </div>
  );
}

/** Heading of a Panel. */
const PanelHead = ({ sub = false, link = false }: { sub?: boolean; link?: boolean }) => (
  <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
    <div className="min-w-0 flex-1"><Line box="h-6" className="h-3.5 w-36" />{sub && <Line box="mt-0.5 h-4" className="h-2.5 w-48" />}</div>
    {link && <Line className="h-3 w-20" />}
  </div>
);

/* -------------------------------------------------------------------- pages */

/** A dashboard card: heading, then rows led by a date, initials or an icon. */
function RowsCard({ mark, sub, link, rows }: { mark: string; sub?: boolean; link?: boolean; rows: number }) {
  return (
    <div className="card min-w-0">
      <PanelHead sub={sub} link={link} />
      <div className="divide-y divide-slate-100">
        {many(rows, (i) => (
          <div key={i} className="flex h-[4.45rem] items-center gap-4 px-5">
            <Block className={mark} />
            <div className="min-w-0 flex-1"><Line className={`h-3.5 ${width(i)}`} /><Line box="h-4" className={`h-2.5 ${width(i + 3)}`} /></div>
            {link && <Bar className="h-2.5 w-14" />}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <Outline className="space-y-6">
      <Header title="w-72" />
      <StatsSkeleton />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <RowsCard mark="h-9 w-9 rounded-lg" sub rows={2} />
        <RowsCard mark="h-12 w-12 rounded-lg" link rows={3} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <RowsCard mark="h-12 w-12 rounded-lg" link rows={3} />
        <RowsCard mark="h-9 w-9 rounded-full" link rows={3} />
      </div>
    </Outline>
  );
}

/** Requests and applications: one card of rows with an icon tile, title and status, text and details. */
export function RecordListSkeleton({ message = false, rows = 5 }: { message?: boolean; rows?: number }) {
  return (
    <Outline className="card divide-y divide-slate-100 overflow-hidden">
      {many(rows, (i) => (
        <div key={i} className={`flex gap-3 px-4 py-3.5 sm:gap-4 sm:px-5 ${message ? 'items-start' : 'items-center'}`}>
          <Block className={`h-9 w-9 rounded-lg ${message ? 'mt-0.5' : ''}`} />
          <div className="min-w-0 flex-1">
            <div className="flex h-6 items-center gap-2"><Bar className={`h-3.5 ${i % 2 ? 'w-32' : 'w-44'}`} /><Block className="h-5 w-16 rounded-md" /></div>
            {message && <Line box="mt-0.5 h-5" className={`h-3 ${width(i + 3)}`} />}
            <div className={`flex items-center gap-3 ${message ? 'mt-1.5 h-4' : 'mt-0.5 h-4'}`}><Bar className="h-2.5 w-28" /><Bar className="h-2.5 w-14" /><Bar className="h-2.5 w-20" /></div>
          </div>
        </div>
      ))}
    </Outline>
  );
}

export function MediaSkeleton({ view = 'grid' }: { view?: 'grid' | 'list' }) {
  if (view === 'list') return <TableSkeleton columns={5} mark="tile" search filter />;
  return (
    <Outline className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/50 px-4 py-3">
        <Filter className="w-full sm:w-72" /><Filter className="w-[22rem]" /><Filter className="ml-auto w-16" />
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-6">
        {many(12, (i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <Block className="aspect-square w-full" />
            <div className="px-3 py-2.5"><Line className={`h-3 ${width(i)}`} /><Line box="mt-0.5 h-4" className="h-2.5 w-4/5" /></div>
          </div>
        ))}
      </div>
    </Outline>
  );
}

export function ActivitySkeleton() {
  return (
    <Outline className="card divide-y divide-slate-100">
      {many(7, (i) => (
        <div key={i} className="px-5 py-4">
          <div className="flex h-5 items-center gap-2"><Bar className="h-3.5 w-32 sm:w-44" /><Block className="h-5 w-16 rounded-md" /><Bar className="hidden h-3 w-20 sm:block" /><Bar className="ml-auto h-2.5 w-28" /></div>
          <Line box="mt-1 h-5" className={`h-3 ${width(i + 1)}`} />
          <Line box="mt-2 h-4" className="h-2.5 w-24" />
        </div>
      ))}
    </Outline>
  );
}

/** Items waiting for approval: icon, title and author on the left, buttons on the right. */
export function ApprovalsSkeleton() {
  return (
    <Outline className="space-y-3">
      {many(3, (i) => (
        <div key={i} className="card flex flex-wrap items-center gap-4 p-4 sm:p-5">
          <Block className="h-10 w-10 rounded-lg" />
          <div className="min-w-0 flex-1"><Line box="h-6" className={`h-3.5 ${width(i)}`} /><Line box="mt-1 h-4" className={`h-2.5 ${width(i + 3)}`} /></div>
          <div className="flex gap-2 max-sm:w-full"><Filter className="w-24" /><Filter className="w-32" /></div>
        </div>
      ))}
    </Outline>
  );
}

export function NotificationsSkeleton() {
  return (
    <Outline className="space-y-0.5 p-2">
      {many(5, (i) => (
        <div key={i} className="flex items-start gap-3 px-3 py-3">
          <Block className="h-9 w-9 rounded-lg" />
          <div className="min-w-0 flex-1"><Line className={`h-3 ${width(i + 3)}`} /><Line box="h-4" className="h-2.5 w-4/5" /><Line box="mt-1 h-4" className="h-2.5 w-16" /></div>
        </div>
      ))}
    </Outline>
  );
}

/** The next seven days above the class list. */
export function WeekSkeleton() {
  return (
    <Outline>
      <Line box="mb-3 h-6" className="h-3.5 w-52" />
      <div className="overflow-hidden rounded-xl border border-slate-200 max-md:divide-y max-md:divide-slate-200 md:grid md:grid-cols-7 md:divide-x md:divide-slate-200">
        {many(7, (i) => (
          <div key={i} className={`min-w-0 md:min-h-[13.3rem] ${i === 1 || i === 2 || i === 4 ? 'flex max-md:gap-4 md:flex-col' : 'hidden md:block'} ${i === 0 ? 'bg-slate-50' : ''}`}>
            <div className="p-3 max-md:w-24 max-md:shrink-0"><Line className="h-3 w-10" /><Line box="mt-1 h-6" className="h-5 w-7" /><Line box="mt-1.5 h-4" className="h-2.5 w-16" /></div>
            {(i === 1 || i === 2 || i === 4) && <div className="min-w-0 flex-1 p-1.5 max-md:py-3 max-md:pr-3"><Block className="h-[5.7rem] w-full rounded-lg" /></div>}
          </div>
        ))}
      </div>
    </Outline>
  );
}

/** Class list: same columns as CLASS_COLS in Classes.tsx. */
export function ClassListSkeleton() {
  const cols = 'grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1.1fr)_4.5rem_6.5rem]';
  return (
    <Outline className="overflow-hidden rounded-xl border border-slate-200">
      <div className={`${cols} hidden h-10 items-center border-b border-slate-200 bg-slate-50 px-5 lg:grid`}>{many(6, (i) => <Bar key={i} className="h-2.5 w-14" />)}</div>
      <div className="divide-y divide-slate-200">
        {many(4, (i) => (
          <div key={i} className={`${cols} items-center gap-y-3 px-4 py-4 sm:px-5`}>
            <div className="max-lg:order-1"><Line box="h-6" className={`h-3.5 ${width(i + 3)}`} /><Line box="mt-0.5 h-5" className="h-3 w-2/5" /></div>
            <div className="max-lg:order-3 max-lg:col-span-2"><Line className="h-3 w-4/5" /><Line className="h-3 w-3/5" /></div>
            <div className="max-lg:order-4 max-lg:col-span-2"><Line className="h-3 w-4/5" /><Line box="mt-0.5 h-5" className="h-3 w-2/5" /></div>
            <div className="flex items-center gap-2 max-lg:order-5"><Block className="h-8 w-8 rounded-full" /><Bar className="h-3 w-24" /></div>
            <Bar className="h-3 w-5 max-lg:order-6" />
            <Block className="h-5 w-20 rounded-md max-lg:order-2" />
          </div>
        ))}
      </div>
    </Outline>
  );
}

export function ClassSkeleton() {
  return (
    <Outline className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Block className="mt-0.5 h-9 w-9 rounded-lg" />
          <div><div className="flex h-[2.125rem] items-center gap-3"><Bar className="h-6 w-48 sm:w-64" /><Block className="h-5 w-16 rounded-md" /></div><Line box="mt-1.5 h-5" className="h-3 w-28" /></div>
        </div>
        <Block className="h-9 w-28 rounded-lg sm:mt-0.5" />
      </div>
      <div className="grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <div className="flex h-[2.45rem] items-center gap-7 border-b border-slate-200 px-3"><Bar className="h-3 w-20" /><Bar className="h-3 w-20" /><Bar className="h-3 w-24" /></div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3"><Filter className="w-44" /><Filter className="w-32" /></div>
            <div>
              <Line box="h-[1.8rem] border-b border-slate-200 pb-2" className="h-3 w-24" />
              <div className="divide-y divide-slate-200">
                {many(4, (i) => (
                  <div key={i} className="flex h-24 items-center gap-4">
                    <Block className="h-12 w-16 rounded-lg" />
                    <div className="min-w-0 flex-1"><Line className={`h-3.5 ${width(i + 3)}`} /><Line className="h-3 w-2/5" /><Line className="h-2.5 w-1/3" /></div>
                    <div className="hidden gap-2 sm:flex">{many(3, (b) => <Block key={b} className="h-8 w-[4.5rem] rounded-lg" />)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-6 max-xl:order-first">
          {/* The next-session card is navy, so its lines are light. */}
          <div className="h-[12.5rem] rounded-xl bg-ink-900 p-5">
            {['h-2.5 w-20', 'mt-5 h-4 w-44', 'mt-3 h-3 w-36', 'mt-9 h-2.5 w-48', 'mt-4 h-2.5 w-28'].map((c) => <span key={c} className={`block max-w-full animate-pulse rounded-full bg-white/15 ${c}`} />)}
          </div>
          <div className="hidden space-y-6 xl:block">
            <div><div className="flex h-5 items-center justify-between"><Bar className="h-3 w-24" /><Bar className="h-3 w-10" /></div><Bar className="mt-2.5 h-1.5 w-full" /></div>
            <div className="divide-y divide-slate-200 border-y border-slate-200">{many(4, (i) => <div key={i} className="flex h-10 items-center justify-between gap-4"><Bar className="h-3 w-20" /><Bar className="h-3 w-32" /></div>)}</div>
          </div>
        </div>
      </div>
    </Outline>
  );
}

/** Form fields: a small label over an input. */
const FieldBox = ({ className = '', box = 'h-[2.45rem]' }: { className?: string; box?: string }) => (
  <div className={`min-w-0 ${className}`}><Line box="mb-1.5 h-5" className="h-2.5 w-24" /><div className={`rounded-lg border border-slate-200 bg-white ${box}`} /></div>
);

/** One section of a form: icon, title and fields. `spans` are sixths of the width; `text` marks a tall field. */
function FormSection({ fields }: { fields: (string | { text: true })[] }) {
  return (
    <section>
      <div className="flex items-center gap-3 px-5 pt-6 sm:px-6"><Block className="h-8 w-8 rounded-lg" /><div><Line className="h-3.5 w-28" /><Line box="h-4" className="h-2.5 w-52" /></div></div>
      <div className="grid gap-x-5 gap-y-5 px-5 pt-5 pb-7 sm:grid-cols-6 sm:px-6">
        {fields.map((f, i) => typeof f === 'string' ? <FieldBox key={i} className={f} /> : <FieldBox key={i} className="sm:col-span-6" box="h-32" />)}
      </div>
    </section>
  );
}
const FULL = 'sm:col-span-6';
const HALF = 'sm:col-span-3';

/** Side card with label and value lines. */
const FactsCard = ({ rows, button = false }: { rows: number; button?: boolean }) => (
  <div className="card"><PanelHead /><div className="space-y-3 px-5 pb-5">
    {many(rows, (i) => <div key={i} className="flex h-6 items-center gap-6"><Bar className="h-2.5 w-16 shrink-0" /><Bar className={`h-3 ${i % 2 ? 'w-24' : 'w-32'}`} /></div>)}
    {button && <Filter className="w-full" />}
  </div></div>
);

/** Edit form: title bar with Save, fields, and the publishing column when the record has one. */
export function FormSkeleton({ side = true, publishing = side }: { side?: boolean; publishing?: boolean }) {
  const form = (
    <div className="stack min-w-0">
      <FormSection fields={side ? [FULL, HALF, HALF, FULL, HALF, HALF, { text: true }] : [HALF, HALF, { text: true }, HALF, HALF]} />
      <FormSection fields={[FULL, FULL]} />
    </div>
  );
  return (
    <Outline>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-3 py-4 sm:pr-6">
        <div className="flex min-w-0 items-center gap-3"><Block className="h-9 w-9 rounded-lg" /><Bar className="h-5 w-36 sm:w-56" /></div>
        <div className="flex h-[2.4rem] items-center gap-2 max-sm:w-full">{publishing && <Filter className="hidden w-32 sm:block" />}<Filter className="w-32" /></div>
      </div>
      {!side ? form : (
        <div className="split">
          {form}
          <div className="side"><div className="stack">
            {publishing && (
              <div className="card">
                <div className="flex items-center gap-3 px-5 pt-6"><Block className="h-8 w-8 rounded-lg" /><div><Line className="h-3.5 w-24" /><Line box="h-4" className="h-2.5 w-36" /></div></div>
                <div className="space-y-0.5 p-5">
                  {many(5, (i) => <div key={i} className="flex h-14 items-start gap-3 py-2"><Block className="mt-0.5 h-4 w-4 rounded-full" /><div className="min-w-0 flex-1"><Line className="h-3 w-20" /><Line box="h-4" className={`h-2.5 ${width(i + 3)}`} /></div></div>)}
                  <div className="flex items-center justify-between pt-5"><div><Line className="h-3 w-20" /><Line box="h-4" className="h-2.5 w-36" /></div><Block className="h-6 w-10 rounded-full" /></div>
                </div>
              </div>
            )}
            <div className="card space-y-2.5 px-5 py-4">
              {many(2, (i) => <div key={i} className="flex h-5 items-center justify-between"><Bar className="h-2.5 w-20" /><Bar className="h-2.5 w-28" /></div>)}
              <div className="flex gap-2 pt-1.5"><Filter className="flex-1" /><Filter className="flex-1" /></div>
            </div>
          </div></div>
        </div>
      )}
    </Outline>
  );
}

/** Request or application: header, what was sent on the left, who and what to do on the right. */
export function RecordSkeleton({ answers = false }: { answers?: boolean }) {
  return (
    <Outline>
      <header>
        <div className="flex items-start gap-3">
          <Block className="mt-0.5 h-9 w-9 rounded-lg" />
          <div className="min-w-0"><div className="flex h-9 items-center gap-3">{!answers && <Block className="h-9 w-9 rounded-lg" />}<Bar className="h-6 w-40 sm:w-56" /><Block className="h-5 w-14 rounded-md" /></div><Line box="mt-1.5 h-5" className="h-3 w-72" /></div>
        </div>
      </header>
      <div className="split">
        <div className="stack min-w-0">
          {answers ? many(3, (s) => (
            <div key={s} className="card"><PanelHead /><div className="grid gap-x-6 gap-y-4 p-5 pt-1 sm:grid-cols-2">{many(6, (i) => <div key={i}><Line box="h-4" className="h-2.5 w-24" /><Line box="mt-0.5 h-5" className={`h-3 ${width(i)}`} /></div>)}</div></div>
          )) : (
            <>
              <div className="card"><PanelHead /><div className="p-5 pt-1"><Line box="h-6" className="h-3 w-4/5" /></div></div>
              <div className="card"><PanelHead /><div className="space-y-5 p-5 pt-1"><div><Line box="mb-1.5 h-5" className="h-2.5 w-14" /><Filter className="w-80" /></div><FieldBox box="h-28" /><Filter className="w-24" /></div></div>
            </>
          )}
        </div>
        <div className="side"><div className="stack"><FactsCard rows={answers ? 4 : 7} /><FactsCard rows={1} button /></div></div>
      </div>
    </Outline>
  );
}

export function SettingsSkeleton() {
  return (
    <Outline>
      <header><Line box="h-[2.125rem]" className="h-6 w-28" /><Line box="mt-1.5 h-5" className="h-3 w-[32rem]" /></header>
      <div className="grid min-w-0 flex-1 content-start lg:grid-cols-[15rem_minmax(0,1fr)] lg:content-stretch">
        <div className="min-w-0 overflow-hidden border-slate-200 p-3 max-lg:border-b lg:border-r">
          <div className="flex gap-1 lg:flex-col lg:gap-0.5">
            {many(9, (i) => <div key={i} className={`flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 ${i === 0 ? 'bg-slate-50' : ''}`}><Block className="h-4 w-4 rounded" /><Bar className={`h-3 ${i % 2 ? 'w-20' : 'w-16'}`} /></div>)}
          </div>
        </div>
        <div className="stack min-w-0"><FormSection fields={[HALF, HALF, HALF, HALF]} /><FormSection fields={[FULL, FULL, FULL]} /><FormSection fields={[HALF, HALF]} /></div>
      </div>
    </Outline>
  );
}

/* ---------------------------------------------- before the page's own code */

/** Settings, account, and the pages of one record fill the whole sheet (.one-card) instead of having page padding. */
export function isRecordPage(pathname: string) {
  if (/^\/manage\/(settings|account)\b/.test(pathname)) return true;
  if (/^\/manage\/(classes\/(?!new\b)|study\/|groups\/)/.test(pathname)) return false;
  return /^\/manage\/[^/]+\/[^/]+/.test(pathname);
}

/** Table shape of each list that is built from a resource definition (resources.tsx). */
const LISTS: Record<string, TableShape> = {
  branches: { columns: 4 },
  staff: { columns: 6, mark: 'avatar', sub: false },
  ministries: { columns: 4, mark: 'tile', filter: true },
  sermons: { columns: 5, mark: 'tile', filter: true },
  events: { columns: 4, mark: 'tile', filter: true },
  news: { columns: 5, mark: 'tile', filter: true },
  campaigns: { columns: 5, mark: 'tile', filter: true },
  speakers: { columns: 3, mark: 'avatar', rows: 3 },
  'sermon-categories': { columns: 1, rows: 3 },
  'news-categories': { columns: 1, rows: 3 },
  people: { columns: 8, mark: 'avatar', sub: false, filter: true },
  courses: { columns: 4, sub: true },
};
export const ResourceListSkeleton = ({ path }: { path: string }) => <TableSkeleton search {...LISTS[path]} chooser={(LISTS[path]?.columns ?? 4) > 1} />;

/** Records whose form has a column on the right, and whether that column has the publishing card. */
const PUBLISHED = ['ministries', 'sermons', 'events', 'news', 'campaigns'];
export const ResourceFormSkeleton = ({ path }: { path: string }) => <FormSkeleton side={PUBLISHED.includes(path) || path === 'people'} publishing={PUBLISHED.includes(path)} />;

/** The whole page for an address, header included: shown until the page itself can render. */
export function RouteSkeleton({ pathname }: { pathname: string }) {
  const [, , page = 'dashboard', id] = pathname.split('/');
  if (id) {
    if (page === 'classes' && id !== 'new') return <ClassSkeleton />;
    if (page === 'study' || page === 'groups') return <FormSkeleton side={false} />;
    if (page === 'requests' || page === 'applications') return <RecordSkeleton answers={page === 'applications'} />;
    return <ResourceFormSkeleton path={page} />;
  }
  switch (page) {
    case 'dashboard': return <DashboardSkeleton />;
    case 'settings': return <SettingsSkeleton />;
    case 'account': return (
      <Outline>
        <header><Line box="h-[2.125rem]" className="h-6 w-44" /><Line box="mt-1.5 h-5" className="h-3 w-80" /></header>
        <div className="stack"><FactsCard rows={5} /><FactsCard rows={2} /><FormSection fields={[FULL, HALF, HALF]} /></div>
      </Outline>
    );
    case 'approvals': return (
      <div className="space-y-6"><Header action={false} />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]"><ApprovalsSkeleton /><div className="card"><PanelHead sub /><NotificationsSkeleton /></div></div>
      </div>
    );
    case 'taxonomy': return (
      <div className="space-y-8"><Header action={false} title="w-64" />
        {['speakers', 'sermon-categories'].map((path) => (
          <div key={path} className="space-y-4"><div className="flex items-end justify-between gap-3"><div><Line box="h-7" className="h-4 w-28" /><Line box="mt-0.5 h-5" className="h-3 w-20" /></div><Filter className="w-32" /></div><ResourceListSkeleton path={path} /></div>
        ))}
      </div>
    );
    case 'classes': return <div className="space-y-6"><Header lines={2} /><WeekSkeleton /><Filter className="w-72" /><ClassListSkeleton /></div>;
    case 'reach': return <div className="space-y-6"><Header action={false} lines={1} /><StatsSkeleton /><TableSkeleton columns={5} /></div>;
    case 'groups': return <div className="space-y-6"><Header lines={1} /><TableSkeleton columns={3} /></div>;
    case 'study': return <div className="space-y-6"><Header lines={1} /><Filter className="w-72" /><TableSkeleton columns={4} /></div>;
    case 'requests': return <div className="space-y-6"><Header action={false} lines={2}><div className="flex flex-wrap gap-2"><Filter className="w-72" /><Filter className="w-96" /></div></Header><RecordListSkeleton message /></div>;
    case 'applications': return (
      <div className="space-y-6"><Header action={false} lines={2} />
        <div className="grid gap-3 sm:grid-cols-3">{many(3, (i) => <div key={i} className="card flex items-center gap-4 p-4"><Block className="h-10 w-10 rounded-lg" /><div><Line box="h-6" className="h-3.5 w-24" /><Line box="h-4" className="h-2.5 w-16" /></div></div>)}</div>
        <div className="flex flex-wrap gap-2"><Filter className="w-full sm:w-72" /><Filter className="w-64" /></div><RecordListSkeleton />
      </div>
    );
    case 'donations': return <div className="space-y-6"><Header><Filter className="w-80" /></Header><StatsSkeleton count={1} /><TableSkeleton columns={7} search filter dates /></div>;
    case 'media': return <div className="space-y-6"><Header /><MediaSkeleton /></div>;
    case 'users': return <div className="space-y-6"><Header /><TableSkeleton columns={4} mark="avatar" search /></div>;
    case 'audit': return <div className="space-y-6"><Header action={false}><Filter className="w-56" /></Header><Block className="h-14 w-full rounded-xl" /><Filter className="w-56" /><ActivitySkeleton /></div>;
    default: return <div className="space-y-4"><Header /><ResourceListSkeleton path={page} /></div>;
  }
}
