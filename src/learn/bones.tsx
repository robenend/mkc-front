import { ReactNode, useEffect, useState } from 'react';
import { Me } from './api';
import { Corner } from './art';
import { Bar, Head, PageTitle, Tabs, Title, useText } from './kit';

/**
 * What each page shows while it loads: the same cards and rows in the same places, with soft blocks for the words and
 * pictures still to come. Titles that are known already are shown as they are. Keep these in step with the pages.
 */

type Known = Me['classes'][number];

/** One soft block. `bone` is in learn.css; the size comes from the caller. */
const B = ({ className }: { className: string }) => <span aria-hidden className={`bone block rounded-full ${className}`} />;
const times = <R,>(n: number, make: (i: number) => R) => Array.from({ length: n }, (_, i) => make(i));
/** Uneven widths look like words rather than stripes. */
const W = ['w-3/5', 'w-2/5', 'w-1/2', 'w-2/3', 'w-5/12'];

/** Tells screen readers it is loading, and explains a long wait. */
function Loading({ children }: { children: ReactNode }) {
  const { t } = useText();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const x = setTimeout(() => setSlow(true), 5000); return () => clearTimeout(x); }, []);
  return (
    <div className="contents">
      <p role="status" className={slow ? 'fixed inset-x-0 bottom-28 z-30 mx-auto w-fit max-w-[85%] rounded-2xl bg-text px-4 py-2 text-center text-[0.8125rem] font-medium text-page' : 'sr-only'}>{slow ? t('Starting up. This can take up to a minute the first time.') : t('Loading…')}</p>
      {children}
    </div>
  );
}

const Rows = ({ n, image }: { n: number; image?: boolean }) => (
  <div className="divide-y divide-line rounded-2xl bg-card px-3">
    {times(n, (i) => (
      <div key={i} className={`flex items-center gap-3 ${image ? 'min-h-19 py-2.5' : 'min-h-15 py-2'}`}>
        <B className={image ? 'h-13.5 w-16 shrink-0 !rounded-xl' : 'h-10.5 w-10.5 shrink-0 !rounded-[0.6875rem]'} />
        <span className="flex-1 space-y-2"><B className={`h-3.5 ${W[i % 5]}`} /><B className="h-2.5 w-20" /></span>
      </div>
    ))}
  </div>
);

/** Home's church rows, also used alone while the classes above them are there already. */
export function ChurchBones() {
  const { t } = useText();
  return (
    <>
      <section className="space-y-1.5">
        <Head title={t('Coming up')} />
        <div className="-mx-4 flex gap-2.5 overflow-hidden px-4">
          {times(2, (i) => <div key={i} className="flex min-h-16 w-54 shrink-0 items-center gap-2.5 rounded-2xl bg-card px-2.5 py-2"><B className="h-11 w-10.5 shrink-0 !rounded-xl" /><span className="flex-1 space-y-2"><B className="h-3.5 w-4/5" /><B className="h-2.5 w-14" /></span></div>)}
        </div>
      </section>
      <section className="space-y-1.5"><Head title={t('New at church')} /><Rows n={4} /></section>
    </>
  );
}

const HomeBones = () => (
  <Loading>
    <div className="flex h-11 items-center gap-2.5"><B className="h-9 w-9 shrink-0 !rounded-xl" /><span className="flex-1 space-y-2"><B className="h-2.5 w-32" /><B className="h-3.5 w-24" /></span></div>
    <div className="relative overflow-hidden rounded-[1.25rem] bg-card p-4">
      <B className="absolute top-3 -right-1 h-24 w-24" />
      <B className="mt-1 h-2.5 w-2/5" /><B className="mt-3 h-4.5 w-1/2" /><B className="mt-3 h-2.5 w-1/3" />
      <div className="mt-5.5 flex items-center gap-3"><B className="h-12 w-24 !rounded-[0.9375rem]" /><B className="h-[5px] w-28" /></div>
    </div>
    <ChurchBones />
  </Loading>
);

function ClassesBones() {
  const { t } = useText();
  return (
    <Loading>
      <PageTitle>{t('Classes')}</PageTitle>
      <Tabs label={t('Classes')} value="mine" onChange={() => {}} items={[{ value: 'mine', label: t('Mine') }, { value: 'open', label: t('To join') }, { value: 'over', label: t('Finished') }]} />
      <div className="space-y-2.5">
        {times(3, (i) => (
          <div key={i} className="relative overflow-hidden rounded-[1.25rem] bg-card p-3.5">
            <B className="absolute top-2 right-1 h-17 w-17" />
            <B className={`mt-1 h-4 ${W[i]}`} /><B className="mt-3 h-3 w-2/5" />
            <div className="mt-8 flex items-center gap-2.5 pb-1"><B className="h-[5px] flex-1" /><B className="h-2.5 w-9" /></div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

/** A class already known from the list keeps its own name, colour and progress while its lessons load. */
export function ClassBones({ known, onBack }: { known?: Known; onBack: () => void }) {
  return (
    <Loading>
      <div className={`relative flex min-h-30 flex-col justify-center overflow-hidden rounded-[1.25rem] p-4 ${known ? `c${known.colour} bg-c-bg` : 'bg-card'}`}>
        {known ? <Corner title={known.title} large /> : <B className="absolute top-3 -right-1 h-24 w-24" />}
        <div className="relative pr-24"><Title onBack={onBack}>{known?.title ?? <><B className="mt-1 h-4.5 w-full" /><B className="mt-2.5 h-4.5 w-3/5" /></>}</Title></div>
        <div className="relative mt-4 flex h-4.5 items-center gap-2.5 pr-24"><div className="max-w-44 flex-1">{known ? <Bar on="class" percent={known.percent} label={known.title} /> : <B className="h-[5px]" />}</div></div>
      </div>
      <div className="flex gap-2">{times(Math.min(4, known?.weeks ?? 4), (i) => <span key={i} className="flex h-11 flex-1 items-center justify-center rounded-[0.8125rem] bg-card"><B className="h-3 w-3/5" /></span>)}</div>
      <div className="space-y-3">
        <div className="space-y-2.5 py-1"><B className="h-4 w-2/5" /><B className="h-3 w-4/5" /></div>
        <div className="space-y-2">
          {times(5, (i) => <div key={i} className="flex min-h-17 items-center gap-3 rounded-2xl bg-card px-3 py-2"><B className="h-11 w-11 shrink-0 !rounded-[0.8125rem]" /><span className="flex-1 space-y-2"><B className={`h-3.5 ${W[(i + 2) % 5]}`} /><B className="h-2.5 w-24" /></span></div>)}
        </div>
      </div>
    </Loading>
  );
}

const Words = ({ lines = ['w-full', 'w-11/12', 'w-full', 'w-3/5'] }: { lines?: string[] }) => <div className="space-y-3.5 pt-1">{lines.map((w, i) => <B key={i} className={`h-3.5 ${w}`} />)}</div>;

/** A lesson or quiz. The list of classes already has its name and which of the two it is. */
export function ItemBones({ known, id, onBack }: { known?: Known; id: string; onBack: () => void }) {
  const step = known?.steps.find((s) => s.id === id);
  const quiz = step?.kind === 'QUIZ';
  return (
    <Loading>
      <Title onBack={onBack} small={known?.title ?? <B className="mt-1 mb-2 h-2.5 w-3/5" />}>{step?.title ?? <B className="h-5 w-2/5" />}</Title>
      {quiz ? (
        <>
          <div className="space-y-3"><B className="h-3 w-24" /><B className="h-[5px]" /></div>
          <B className="h-4.5 w-4/5" />
          <div className="space-y-3">{times(4, (i) => <div key={i} className="flex min-h-14 items-center gap-3 rounded-2xl bg-card px-3.5"><B className="h-8 w-8 shrink-0 !rounded-[0.625rem]" /><B className={`h-3.5 ${W[i]}`} /></div>)}</div>
        </>
      ) : (
        <>
          <div className="flex h-6 items-center gap-1.5"><B className="h-1 flex-1" /><B className="h-1 flex-1" /></div>
          <div className="flex items-center gap-3 rounded-2xl bg-card px-3.5 py-3"><B className="h-6 w-6 shrink-0 !rounded-lg" /><span className="flex-1 space-y-2 py-0.5"><B className="h-2.5 w-28" /><B className="h-3.5 w-36" /></span></div>
          <B className="mt-1 h-4 w-1/4" />
          <div className="space-y-4">{times(3, (i) => <div key={i} className="flex gap-3"><B className="h-6 w-6 shrink-0 !rounded-lg" /><span className="flex-1 space-y-2.5 pt-1"><B className="h-3.5 w-full" /><B className={`h-3.5 ${W[i]}`} /></span></div>)}</div>
          <div className="flex h-40 items-center justify-center rounded-[1.25rem] bg-card"><B className="h-32 w-32" /></div>
        </>
      )}
      <div className="mt-auto flex gap-2 pb-3">{!quiz && <B className="h-12 w-12 shrink-0 !rounded-[0.9375rem]" />}<B className="h-12 flex-1 !rounded-[0.9375rem]" /></div>
    </Loading>
  );
}

export function SermonsBones() {
  const { t } = useText();
  return <Loading><PageTitle>{t('Sermons')}</PageTitle><div className="space-y-4.5">{times(3, (i) => <div key={i}><B className="aspect-[2.05] w-full !rounded-[1.25rem]" /><B className={`mt-3.5 h-4 ${W[i]}`} /><B className="mt-2.5 mb-1 h-2.5 w-2/5" /></div>)}</div></Loading>;
}

/** The News title row, with its way to the events, is passed in: it works before the news is there. */
export const NewsBones = ({ head }: { head: ReactNode }) => (
  <Loading>
    {head}
    <div className="overflow-hidden rounded-[1.25rem] bg-card"><B className="aspect-[2.1] w-full !rounded-none" /><div className="space-y-2.5 p-3.5"><B className="h-4 w-3/5" /><B className="h-3 w-full" /><B className="h-3 w-4/5" /><B className="h-2.5 w-16" /></div></div>
    <Rows n={4} image />
  </Loading>
);

export function EventsBones({ onBack }: { onBack: () => void }) {
  const { t } = useText();
  return (
    <Loading>
      <Title onBack={onBack} small={t('What is coming up at church')}>{t('Events')}</Title>
      <div className="space-y-2.5">
        {times(3, (i) => (
          <div key={i} className="overflow-hidden rounded-[1.25rem] bg-card">
            {i === 0 && <B className="aspect-[2.3] w-full !rounded-none" />}
            <div className="flex gap-3.5 p-3.5"><B className="h-15 w-13 shrink-0 !rounded-[0.875rem]" /><span className="flex-1 space-y-2.5 pt-1"><B className={`h-4 ${W[i]}`} /><B className="h-3 w-1/2" /><B className="h-3 w-full" /><B className="h-3 w-3/4" /></span></div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

/** One sermon or one news story: its picture or video, then the text. */
export const StoryBones = ({ onBack }: { onBack: () => void }) => (
  <Loading>
    <Title onBack={onBack} small={<B className="mt-1 mb-2 h-2.5 w-2/5" />}><B className="h-5 w-4/5" /></Title>
    <B className="aspect-video w-full !rounded-[1.25rem]" />
    <Words /><Words lines={['w-full', 'w-10/12', 'w-2/5']} />
  </Loading>
);

function MeBones() {
  const { t } = useText();
  return (
    <Loading>
      <div className="flex items-center gap-3"><B className="h-13 w-13 shrink-0 !rounded-[1.0625rem]" /><span className="flex-1 space-y-2"><B className="h-4 w-28" /><B className="h-3 w-40" /></span></div>
      <div className="flex rounded-[1.25rem] bg-card p-4">{times(3, (i) => <span key={i} className="flex-1 space-y-2.5 py-0.5"><B className="h-5 w-7" /><B className="h-2.5 w-3/5" /></span>)}</div>
      <section className="space-y-2">
        <h2 className="text-[0.9375rem] font-semibold">{t('My classes')}</h2>
        <div className="divide-y divide-line rounded-[1.25rem] bg-card px-3.5">{times(2, (i) => <div key={i} className="flex min-h-14 items-center gap-3 py-2"><B className="h-9 w-9 shrink-0 !rounded-xl" /><span className="flex-1"><B className={`h-3.5 ${W[i + 2]}`} /></span><B className="h-[5px] w-16" /><B className="h-2.5 w-10" /></div>)}</div>
      </section>
      <section className="space-y-2">
        <B className="h-3.5 w-28" />
        <div className="grid grid-cols-3 gap-y-4 rounded-[1.25rem] bg-card px-2 py-4 min-[380px]:grid-cols-6">{times(6, (i) => <span key={i} className="flex flex-col items-center gap-2"><B className="h-10 w-10 !rounded-[0.8125rem]" /><B className="h-2.5 w-9" /></span>)}</div>
      </section>
    </Loading>
  );
}

/** Before it is known who is using the app: the page of this address, still empty. */
export function PageBones({ parts, onBack, newsHead }: { parts: string[]; onBack: () => void; newsHead: ReactNode }) {
  const [page = '', deeper] = parts;
  if (page === 'sermons') return deeper ? <StoryBones onBack={onBack} /> : <SermonsBones />;
  if (page === 'news') return deeper ? <StoryBones onBack={onBack} /> : <NewsBones head={newsHead} />;
  if (page === 'events') return <EventsBones onBack={onBack} />;
  if (page === 'classes') return <ClassesBones />;
  if (page === 'me') return <MeBones />;
  if (page) return deeper ? <ItemBones id={deeper} onBack={onBack} /> : <ClassBones onBack={onBack} />;
  return <HomeBones />;
}
