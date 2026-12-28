import { MouseEvent, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useT } from '../lib/i18n';
import { EmptyState } from '../pages/manage/kit';
import {
  columnVisibilityFeature,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type CellData,
  type ColumnDef,
  type ColumnVisibilityState,
  type RowData,
  type SortingState,
  type TableFeatures,
  type Updater,
} from '@tanstack/react-table';

declare module '@tanstack/table-core' {
  interface ColumnMeta<in out TFeatures extends TableFeatures, in out TData extends RowData, TValue extends CellData = CellData> {
    /** Classes for the body cells of this column. */
    className?: string;
    /** Classes for the header cell. */
    headerClassName?: string;
    /** Name shown in the column chooser when the header is not plain text. */
    label?: string;
  }
}

/**
 * One feature set for every table (TanStack needs it to be stable, so it lives at module scope).
 * Tables whose data the server sorts pass `manualSorting`, which skips the in-browser sort.
 */
export const tableFeats = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, datetime: sortFn_datetime, text: sortFn_text },
  columnVisibilityFeature,
});
export type TableCol<T extends RowData> = ColumnDef<typeof tableFeats, T, any>;
export type { SortingState };

const resolve = <S,>(updater: Updater<S>, prev: S): S => (typeof updater === 'function' ? (updater as (p: S) => S)(prev) : updater);

/**
 * Sort order kept in the URL (`?sort=title&dir=desc`), so a reload or a shared link shows the same order.
 * Changing the sort returns to page 1.
 */
export function useSortParam(): { sorting: SortingState; setSorting: (s: SortingState) => void; query: { sort?: string; dir?: string } } {
  const [params, setParams] = useSearchParams();
  const sort = params.get('sort') ?? '';
  const dir = params.get('dir') === 'desc' ? 'desc' : 'asc';
  const sorting: SortingState = sort ? [{ id: sort, desc: dir === 'desc' }] : [];
  const setSorting = (next: SortingState) => {
    const p = new URLSearchParams(params);
    if (next[0]) {
      p.set('sort', next[0].id);
      p.set('dir', next[0].desc ? 'desc' : 'asc');
    } else {
      p.delete('sort');
      p.delete('dir');
    }
    p.delete('page');
    setParams(p, { replace: true });
  };
  return { sorting, setSorting, query: sort ? { sort, dir } : {} };
}

interface Props<T extends RowData> {
  /** Accessible name of the table, e.g. "Sermons". */
  label: string;
  data: T[];
  columns: TableCol<T>[];
  getRowId?: (row: T) => string;
  /** Sorting done by the server (e.g. from useSortParam). Without it, sorting runs in the browser on the rows given. */
  serverSort?: { sorting: SortingState; setSorting: (s: SortingState) => void };
  /** Clicking anywhere on a row opens this page (links and buttons inside the row still work on their own). */
  rowHref?: (row: T) => string | null;
  /** Shows a thin progress bar while newer data loads in the background. */
  refreshing?: boolean;
  /** Turns on the column chooser and remembers the choice in this browser under this key. */
  storageKey?: string;
  /** Extra controls on the left of the table's top bar. */
  toolbar?: ReactNode;
  footer?: ReactNode;
  empty?: ReactNode;
}

export function DataTable<T extends RowData>({ label, data, columns, getRowId, serverSort, rowHref, refreshing, storageKey, toolbar, footer, empty }: Props<T>) {
  const { t } = useT();
  const navigate = useNavigate();
  const [clientSorting, setClientSorting] = useState<SortingState>([]);
  const sorting = serverSort?.sorting ?? clientSorting;
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>(() => {
    if (!storageKey) return {};
    try {
      return JSON.parse(localStorage.getItem(`table-cols:${storageKey}`) ?? '{}');
    } catch {
      return {};
    }
  });
  useEffect(() => {
    if (storageKey) localStorage.setItem(`table-cols:${storageKey}`, JSON.stringify(columnVisibility));
  }, [storageKey, columnVisibility]);

  // TanStack only sorts columns that have an accessor. Columns that just render a cell get one that reads
  // the field named by their id ("speaker.name" → row.speaker.name), so a click on the header can sort them.
  const tableColumns = useMemo(
    () => columns.map((c) => {
      if (c.enableSorting === false || !c.id || 'accessorFn' in c || 'accessorKey' in c) return c;
      const path = c.id.split('.');
      return { ...c, accessorFn: (row: T) => path.reduce<any>((v, k) => (v == null ? v : v[k]), row) } as TableCol<T>;
    }),
    [columns],
  );

  const table = useTable({
    features: tableFeats,
    columns: tableColumns,
    data,
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
    manualSorting: !!serverSort,
    enableMultiSort: false,
    sortDescFirst: false,
    state: { sorting, columnVisibility },
    onSortingChange: (u) => (serverSort ? serverSort.setSorting(resolve(u, sorting)) : setClientSorting((p) => resolve(u, p))),
    onColumnVisibilityChange: (u) => setColumnVisibility((p) => resolve(u, p)),
  });

  const rows = table.getRowModel().rows;
  const hideable = table.getAllLeafColumns().filter((c) => c.getCanHide());

  function onRowClick(e: MouseEvent<HTMLTableRowElement>, href: string | null) {
    if (!href || (e.target as HTMLElement).closest('a,button,input,select,textarea,label,[role="button"]')) return;
    if (window.getSelection()?.toString()) return; // the user is selecting text
    if (e.metaKey || e.ctrlKey) window.open(href, '_blank');
    else navigate(href);
  }

  return (
    <div>
      {(toolbar || (storageKey && hideable.length > 0)) && (
        <div className="flex flex-wrap items-center gap-3 pb-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{toolbar}</div>
          {storageKey && hideable.length > 0 && (
            <div className="ml-auto"><ColumnChooser
              columns={hideable.map((c) => ({
                id: c.id,
                label: c.columnDef.meta?.label ?? (typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id),
                visible: c.getIsVisible(),
                toggle: () => c.toggleVisibility(),
              }))}
              onReset={() => table.resetColumnVisibility()}
            /></div>
          )}
        </div>
      )}
      <div className="relative overflow-x-auto rounded-xl border border-slate-200">
        {refreshing && (
          <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-brand-50" role="status" aria-label={t('Updating')}>
            <div className="h-full w-1/3 animate-[upload_1.2s_ease-in-out_infinite] bg-brand-700" />
          </div>
        )}
        <table className={`w-full text-left text-sm transition-opacity ${refreshing ? 'opacity-70' : ''}`} aria-label={label} aria-busy={refreshing || undefined}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const col = header.column;
                  const sorted = col.getIsSorted();
                  const canSort = col.getCanSort();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : canSort ? 'none' : undefined}
                      className={`h-10 border-b border-slate-200 bg-slate-50 px-4 font-sans text-[0.8125rem] font-medium tracking-normal whitespace-nowrap text-slate-500 normal-case first:pl-5 last:pr-5 ${col.columnDef.meta?.headerClassName ?? ''}`}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={col.getToggleSortingHandler()}
                          className={`group -mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium transition-colors hover:text-ink-900 ${sorted ? 'text-ink-900' : ''}`}
                          title={sorted === 'asc' ? t('Sorted A→Z / oldest first. Click to reverse.') : sorted === 'desc' ? t('Sorted Z→A / newest first. Click to clear.') : t('Click to sort')}
                        >
                          <table.FlexRender header={header} />
                          <SortIcon dir={sorted} />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const href = rowHref?.(row.original) ?? null;
              return (
                <tr
                  key={row.id}
                  onClick={href ? (e) => onRowClick(e, href) : undefined}
                  className={`group/row transition-colors hover:bg-slate-50/80 focus-within:bg-slate-50 ${href ? 'cursor-pointer' : ''}`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={`px-4 py-3.5 align-middle text-sm text-slate-600 first:pl-5 last:pr-5 ${cell.column.columnDef.meta?.className ?? ''}`}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={table.getVisibleLeafColumns().length} className="px-5 py-4 text-center text-sm text-slate-500">
                  {empty ?? <EmptyState compact title={t('Nothing to show.')} />}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {footer && <div className="pt-4">{footer}</div>}
    </div>
  );
}

function SortIcon({ dir }: { dir: false | 'asc' | 'desc' }) {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className={`shrink-0 transition-opacity ${dir ? 'opacity-100' : 'opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60'}`}>
      <path d="M3 4.5 6 1.5l3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        className={dir === 'asc' ? 'text-brand-700' : dir ? 'opacity-25' : ''} />
      <path d="M3 7.5 6 10.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        className={dir === 'desc' ? 'text-brand-700' : dir ? 'opacity-25' : ''} />
    </svg>
  );
}

function ColumnChooser({ columns, onReset }: { columns: { id: string; label: string; visible: boolean; toggle: () => void }[]; onReset: () => void }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const hidden = columns.filter((c) => !c.visible).length;
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#b9c6d8] bg-[#e6ecf4] px-3 py-1.5 text-xs font-semibold text-ink-900 transition-colors hover:border-[#93a5bd] hover:bg-[#d6dfeb]">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M15 3v18" /></svg>
        {t('Columns')}
        {hidden > 0 && <span className="rounded-full bg-brand-50 px-1.5 text-[0.625rem] text-brand-700 tabular-nums">{t('{n} hidden', { n: hidden })}</span>}
      </button>
      {open && (
        <div className="menu-pop absolute right-0 z-30 mt-2 w-56 rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl shadow-ink-900/10">
          <p className="px-2.5 pt-1.5 pb-1 text-[0.6875rem] font-semibold tracking-wide text-slate-400 uppercase">{t('Show columns')}</p>
          {columns.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <input type="checkbox" checked={c.visible} onChange={c.toggle} />
              {c.label}
            </label>
          ))}
          {hidden > 0 && (
            <button type="button" onClick={onReset} className="mt-1 w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-brand-700 hover:bg-brand-50">{t('Show all columns')}</button>
          )}
        </div>
      )}
    </div>
  );
}
