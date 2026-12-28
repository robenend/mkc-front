import { ReactNode } from 'react';
import { useI18n } from '../lib/i18n';

/**
 * Loading outlines for the public pages. Each has the same grid, picture shape and text lines as the content
 * it stands in for (see cards.tsx and the pages), so nothing moves when the content arrives.
 */

const Bar = ({ className }: { className: string }) => <div className={`skeleton rounded-full ${className}`} />;
const many = (n: number, item: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => item(i));
/** Different line lengths, so the cards do not look stamped. */
const TITLES = ['w-4/5', 'w-3/5', 'w-11/12', 'w-2/3', 'w-3/4', 'w-1/2'];
const title = (i: number) => TITLES[i % TITLES.length]!;

/** Tells screen readers that content is loading; the shapes themselves are hidden from them. */
function Outline({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{t('loading')}</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}

/** Large picture beside a label, a big title, text and an arrow link: latest sermon and lead article. */
function Lead({ shape }: { shape: string }) {
  return (
    <div className="mb-16 grid items-center gap-8 sm:mb-20 lg:grid-cols-12 lg:gap-14">
      <div className={`skeleton rounded-[2rem] lg:col-span-7 ${shape}`} />
      <div className="lg:col-span-5">
        <Bar className="h-3 w-48" />
        <Bar className="mt-5 h-9 w-11/12 lg:h-11" />
        <Bar className="mt-3 h-9 w-3/5 lg:h-11" />
        <Bar className="mt-7 h-4 w-full" />
        <Bar className="mt-3 h-4 w-4/5" />
        <div className="mt-8 flex items-center gap-3"><Bar className="h-4 w-24" /><Bar className="h-11 w-11" /></div>
      </div>
    </div>
  );
}

/** Room for buttons or a badge that appear in the dark banner once the page has loaded. */
export function BannerSkeleton({ widths, className }: { widths: string[]; className: string }) {
  return <div className="flex flex-wrap gap-2" aria-hidden>{widths.map((w, i) => <span key={i} className={`animate-pulse rounded-full bg-white/10 ${w} ${className}`} />)}</div>;
}

const cardGrid = 'grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4';

export function SermonsSkeleton({ lead }: { lead?: boolean }) {
  return (
    <Outline>
      {lead && <Lead shape="aspect-video" />}
      <div className={cardGrid}>
        {many(6, (i) => (
          <div key={i}>
            <div className="skeleton aspect-video rounded-[1.5rem]" />
            <Bar className="mt-5 h-3 w-28" />
            <Bar className={`mt-3.5 h-5 ${title(i)}`} />
            <Bar className="mt-3.5 h-3.5 w-3/5" />
          </div>
        ))}
      </div>
    </Outline>
  );
}

export function NewsSkeleton({ lead }: { lead?: boolean }) {
  return (
    <Outline>
      {lead && <Lead shape="aspect-[16/10]" />}
      <div className={cardGrid}>
        {many(6, (i) => (
          <div key={i}>
            <div className="skeleton aspect-[16/10] rounded-[1.5rem]" />
            <Bar className="mt-5 h-3 w-40" />
            <Bar className={`mt-3.5 h-5 ${title(i)}`} />
            <Bar className="mt-4 h-3.5 w-full" />
            <Bar className="mt-2.5 h-3.5 w-3/4" />
          </div>
        ))}
      </div>
    </Outline>
  );
}

/** The next event, over the bottom of the banner. */
export function NextEventSkeleton() {
  return (
    <div className="grid overflow-hidden rounded-[2rem] bg-white shadow-2xl ring-1 shadow-ink-900/10 ring-slate-200/70 lg:grid-cols-12" aria-hidden>
      <div className="skeleton relative aspect-[16/9] lg:col-span-5 lg:aspect-auto lg:min-h-[20rem]">
        <span className="absolute bottom-5 left-5 h-20 w-20 rounded-2xl bg-white/80" />
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
        <Bar className="h-3 w-40" />
        <Bar className="mt-5 h-9 w-3/5" />
        <div className="mt-6 flex gap-6"><Bar className="h-4 w-24" /><Bar className="h-4 w-36" /></div>
        <Bar className="mt-5 h-4 w-4/5" />
        <div className="mt-8 flex flex-wrap gap-3"><Bar className="h-9 w-32" /><Bar className="h-9 w-36" /></div>
      </div>
    </div>
  );
}

/** Month on the left, rows with a large date on the right. */
export function EventsSkeleton() {
  return (
    <Outline>
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-3 lg:pt-9"><Bar className="h-5 w-36" /></div>
        <div className="border-b border-slate-200 lg:col-span-9">
          {many(3, (i) => (
            <div key={i} className="flex items-center gap-5 border-t border-slate-200 py-7 sm:gap-10 sm:py-9">
              <div className="w-20 shrink-0 sm:w-28">
                <div className="skeleton h-12 w-16 rounded-xl sm:h-[4.5rem] sm:w-24" />
                <Bar className="mt-2 h-3 w-16" />
              </div>
              <div className="min-w-0 flex-1">
                <Bar className={`h-6 max-w-md sm:h-7 ${title(i)}`} />
                <div className="mt-4 flex gap-5"><Bar className="h-3.5 w-28" /><Bar className="h-3.5 w-24" /></div>
                <Bar className="mt-3 h-3.5 w-3/5" />
              </div>
              <Bar className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
            </div>
          ))}
        </div>
      </div>
    </Outline>
  );
}

export function MinistriesSkeleton() {
  return (
    <Outline>
      <div className="mb-12 flex items-end justify-between gap-4 border-b border-slate-200 pb-8">
        <div className="flex-1"><Bar className="mb-9 h-3 w-32" /><Bar className="h-7 w-full max-w-2xl" /><Bar className="mt-3 h-7 w-11/12 max-w-xl" /><Bar className="mt-3 h-7 w-32" /></div>
        <Bar className="hidden h-8 w-28 sm:block" />
      </div>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
        {many(6, (i) => (
          <div key={i}>
            <div className="skeleton relative aspect-[16/10] rounded-[1.75rem]"><span className="absolute top-4 left-4 h-6 w-11 rounded-full bg-white/80" /></div>
            <div className="flex items-start justify-between gap-4 px-1 pt-5">
              <div className="flex-1"><Bar className={`mt-1 h-7 ${title(i)}`} /><Bar className="mt-5 h-3.5 w-full" /><Bar className="mt-3 h-3.5 w-3/4" /></div>
              <Bar className="mt-1 h-11 w-11 shrink-0" />
            </div>
          </div>
        ))}
      </div>
    </Outline>
  );
}

export function PeopleSkeleton({ lead }: { lead?: boolean }) {
  return (
    <Outline>
      {lead && (
        <div className="mb-16 grid items-center gap-8 rounded-[2rem] border border-slate-200 p-4 sm:mb-20 sm:p-5 lg:grid-cols-12 lg:gap-12">
          <div className="skeleton aspect-[4/3] rounded-[1.5rem] lg:col-span-5 lg:aspect-[5/4]" />
          <div className="px-3 pb-4 lg:col-span-7 lg:px-0 lg:pr-8">
            <Bar className="h-3 w-32" /><Bar className="mt-6 h-10 w-3/5" /><Bar className="mt-7 h-4 w-4/5" />
            <div className="mt-8 border-l-2 border-slate-200 pl-6"><Bar className="h-5 w-full max-w-xl" /><Bar className="mt-3 h-5 w-3/4 max-w-md" /></div>
          </div>
        </div>
      )}
      <Bar className="h-3 w-36" />
      <Bar className="mt-6 mb-9 h-8 w-64" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {many(3, (i) => (
          <div key={i} className="rounded-[1.75rem] border border-slate-200 p-3">
            <div className="skeleton aspect-[5/4] rounded-[1.25rem]" />
            <div className="px-3 pt-5 pb-3"><Bar className="h-3 w-28" /><Bar className={`mt-3 h-5 ${title(i)}`} /><Bar className="mt-4 h-3 w-full" /><Bar className="mt-2 h-3 w-4/5" /></div>
          </div>
        ))}
      </div>
    </Outline>
  );
}

export function CampaignsSkeleton() {
  return (
    <Outline>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {many(2, (i) => (
          <div key={i} className="overflow-hidden rounded-[2rem] bg-white ring-1 ring-slate-200/80">
            <div className="skeleton aspect-[16/9]" />
            <div className="p-7 sm:p-8">
              <Bar className={`h-6 ${title(i)}`} /><Bar className="mt-4 h-3.5 w-full" /><Bar className="mt-2.5 h-3.5 w-2/3" />
              <div className="mt-9 flex items-end justify-between"><Bar className="h-7 w-36" /><Bar className="h-4 w-10" /></div>
              <Bar className="mt-3 h-2.5 w-full" /><Bar className="mt-7 h-[3.25rem] w-full" />
            </div>
          </div>
        ))}
      </div>
    </Outline>
  );
}

export function SearchSkeleton() {
  return (
    <Outline>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3"><Bar className="h-6 w-32" /></div>
        <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-9">
          {many(5, (i) => (
            <div key={i} className="flex items-center justify-between gap-6 py-5">
              <div className="flex-1"><Bar className={`h-5 max-w-md ${title(i)}`} /><Bar className="mt-3 h-3.5 w-3/4 max-w-lg" /></div>
              <Bar className="h-10 w-10 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </Outline>
  );
}

/** Paragraphs of text. */
export function TextSkeleton() {
  return (
    <Outline>
      {many(3, (p) => (
        <div key={p} className="mb-9 space-y-3.5"><Bar className="h-4 w-full" /><Bar className="h-4 w-11/12" /><Bar className="h-4 w-full" /><Bar className={`h-4 ${title(p + 1)}`} /></div>
      ))}
    </Outline>
  );
}

/** Home page: the ministries tiles, which come first. */
export function HomeSkeleton() {
  return (
    <Outline className="py-20 sm:py-28">
      <Bar className="h-3 w-32" />
      <Bar className="mt-7 mb-14 h-12 w-80 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:auto-rows-[17rem] lg:grid-cols-4">
        {many(5, (i) => (
          <div key={i} className={`skeleton relative min-h-72 rounded-[2rem] lg:min-h-0 ${i === 0 ? 'lg:col-span-2 lg:row-span-2' : ''}`}>
            <div className="absolute inset-x-7 bottom-7"><div className={`h-6 rounded-full bg-white/80 ${title(i)}`} />{i === 0 && <div className="mt-4 h-3.5 w-3/5 rounded-full bg-white/80" />}</div>
          </div>
        ))}
      </div>
    </Outline>
  );
}
