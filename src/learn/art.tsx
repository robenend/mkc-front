import { ReactNode } from 'react';
import { Step } from './api';
import { Icon, useText } from './kit';

/**
 * Covers for lessons and quizzes, drawn here so every lesson has a picture without anyone uploading one.
 * The subject is found in the title (Amharic, Afaan Oromoo or English); other lessons get one by their place.
 */
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const rays = (n: number, r1: number, r2: number, cx = 60, cy = 60) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n; return `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)}L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`; }).join('');

const ART: Record<string, ReactNode> = {
  book: <><path {...S} d="M60 38c-10-8-24-9-36-6v50c12-3 26-2 36 6 10-8 24-9 36-6V32c-12-3-26-2-36 6Zm0 0v50" /><path d="M60 8v18M51 15h18" {...S} className="text-[#f2b544]" /></>,
  trinity: <><g {...S}><circle cx="60" cy="44" r="22" /><circle cx="44" cy="70" r="22" /><circle cx="76" cy="70" r="22" /></g><circle cx="60" cy="61" r="6" fill="#f2b544" /></>,
  cross: <><path {...S} strokeWidth={2.5} className="text-[#f2b544]" d={rays(16, 44, 54, 60, 48)} /><path d="M54 20h12v20h18v12H66v44H54V52H36V40h18Z" fill="currentColor" /></>,
  spirit: <><path d="M60 12c6 18 26 28 26 52a26 26 0 0 1-52 0c0-12 6-18 10-26 4 6 8 8 10 8 2-12-2-22 6-34Z" fill="#f2b544" /><path d="M60 54c4 9 12 12 12 22a12 12 0 0 1-24 0c0-10 8-13 12-22Z" fill="currentColor" /></>,
  wings: <><path d="M56 60C40 34 24 26 8 28c2 16 10 24 20 28-6 2-10 2-14 1 6 14 24 18 42 9ZM64 60c16-26 32-34 48-32-2 16-10 24-20 28 6 2 10 2 14 1-6 14-24 18-42 9Z" fill="currentColor" /><ellipse cx="60" cy="24" rx="14" ry="5" {...S} className="text-[#f2b544]" /><circle cx="60" cy="42" r="8" fill="currentColor" /><path d="M54 54h12l8 40H46Z" fill="currentColor" /></>,
  people: <><circle cx="42" cy="38" r="12" fill="currentColor" /><path d="M20 90c0-22 8-34 22-34s22 12 22 34Z" fill="currentColor" /><circle cx="80" cy="42" r="11" fill="#f2b544" /><path d="M62 90c0-20 6-30 18-30s20 10 20 30Z" fill="#f2b544" /></>,
  rescue: <><path d="M16 74c12-8 22-8 32 0h22c8 0 8 10 0 10H54M70 80l24-12c8-4 14 4 8 10L74 98H34l-18-8Z" {...S} /><path d="M60 58C44 46 40 38 44 30c4-7 13-6 16 1 3-7 12-8 16-1 4 8 0 16-16 28Z" fill="#f2b544" /></>,
  church: <><path d="M60 8v20M52 15h16" {...S} className="text-[#f2b544]" /><path d="M60 28 84 50v46H36V50ZM36 62 16 72v24h20ZM84 62l20 10v24H84Z" fill="currentColor" /><path d="M52 96V78a8 8 0 0 1 16 0v18Z" fill="#0a2244" /><circle cx="60" cy="54" r="6" fill="#f2b544" /></>,
  hands: <><path d="M60 24c10 14 14 30 14 44l14 14-12 16-16-14-16 14-12-16 14-14c0-14 4-30 14-44Z" fill="currentColor" /><path d="M60 24v60" stroke="#0a2244" strokeWidth="3" /><path {...S} className="text-[#f2b544]" strokeWidth={2.5} d="M60 6v8M36 12l4 8M84 12l-4 8" /></>,
  cup: <><path d="M36 40h48c0 22-8 34-20 37v13h14v8H42v-8h14V77C44 74 36 62 36 40Z" fill="currentColor" /><circle cx="60" cy="24" r="14" fill="#f2b544" /><path d="M60 16v16M52 24h16" stroke="#0a2244" strokeWidth="3" strokeLinecap="round" /></>,
  rings: <><circle cx="46" cy="66" r="24" {...S} strokeWidth={6} /><circle cx="74" cy="66" r="24" {...S} strokeWidth={6} className="text-[#f2b544]" /><path d="m46 42-9-11 5-7h8l5 7Z" fill="currentColor" /></>,
  heart: <><path d="M60 98C24 72 14 54 22 36c8-16 30-14 38 4 8-18 30-20 38-4 8 18-2 36-38 62Z" fill="currentColor" /><path d="M56 42h8v11h11v8H64v18h-8V61H45v-8h11Z" fill="#f2b544" /></>,
  sprout: <><path d="M60 98V56" {...S} strokeWidth={5} /><path d="M60 62C36 62 26 48 26 30c22 0 34 12 34 32Z" fill="currentColor" /><path d="M60 54c0-18 10-30 34-30 0 20-12 30-34 30Z" fill="#f2b544" /><path d="M30 98h60" {...S} /></>,
  sunrise: <><path d="M28 76a32 32 0 0 1 64 0Z" fill="#f2b544" /><path {...S} strokeWidth={4} d="M60 18v14M22 34l10 10M98 34 88 44M10 76h10M100 76h10M20 90h80M36 102h48" /></>,
  city: <><path d="M14 96V62h14V46h12v16h10V34l10-14 10 14v28h10V46h12v16h14v34Z" fill="currentColor" /><path d="M54 96V80a6 6 0 0 1 12 0v16Z" fill="#0a2244" /><path {...S} className="text-[#f2b544]" strokeWidth={2.5} d="M60 4v8M34 14l5 8M86 14l-5 8" /></>,
  quiz: <><circle cx="60" cy="58" r="38" {...S} strokeWidth={6} /><path d="m43 59 12 12 24-26" {...S} strokeWidth={8} className="text-[#f2b544]" /></>,
};
/** Most particular subjects first: "marriage" before "church". */
const SUBJECTS: [string, RegExp][] = [
  ['trinity', /ሥላሴ|trinity|sadan/i], ['spirit', /መንፈስ|spirit|hafuur/i], ['wings', /መላእክ|angel|ergamoot/i], ['rescue', /ድነት|salvation|fayyin/i],
  ['cup', /ምሥጢራት|ordinance|supper|እራት|sirnoota qulq|irbaat/i], ['rings', /ሌሎች ሥርዓ|practices|marriage|ጋብቻ|sirnoota biraa|fuudha/i],
  ['hands', /ኃላፊነት|responsib|gaafatam|prayer|ጸሎት|kadhann/i], ['church', /ቤተ ክርስቲያን|church|waldaa/i], ['book', /መጽሐፍ|bible|macaaf/i],
  ['sunrise', /ምጽአት|coming|dhufaat|resurrection|ትንሣኤ/i], ['city', /ዘላለም|eternal|bara baraa|heaven/i], ['heart', /ሥነ ምግባር|conduct|naamus|love|ፍቅር|jaalal/i],
  ['sprout', /አደራ|ቅድስና|steward|holi|imaan|qulqullumm/i], ['cross', /ወልድ|ክርስቶስ|ኢየሱስ|\bson\b|christ|jesus|\bilma|kiristoos|yesuus/i], ['people', /ሰው|human|people|\bnama\b/i],
];
const REST = ['book', 'heart', 'sprout', 'sunrise', 'people', 'cross', 'hands', 'city'];
const GROUNDS = [['#c2103a', '#4d0720'], ['#2458a8', '#0b1f47'], ['#8a2f86', '#2c0d3d'], ['#11796f', '#06302f'], ['#b8641b', '#4a1d0a']];

const subjectOf = (title: string, quiz: boolean | undefined, index: number) => (quiz ? 'quiz' : SUBJECTS.find(([, words]) => words.test(title))?.[0] ?? REST[index % REST.length]);
/** Only the drawing, for the large banner. */
export const Drawing = ({ title, quiz, index, className }: { title: string; quiz?: boolean; index: number; className: string }) => <svg aria-hidden viewBox="0 0 120 120" className={className}>{ART[subjectOf(title, quiz, index)]}</svg>;

export function Art({ title, quiz, index }: { title: string; quiz?: boolean; index: number }) {
  const [from, to] = quiz ? ['#26375c', '#0d172e'] : GROUNDS[index % GROUNDS.length];
  return (
    <span aria-hidden className="absolute inset-0 text-white" style={{ background: `radial-gradient(120% 90% at 75% 0%, ${from}, ${to})` }}>
      <Drawing title={title} quiz={quiz} index={index} className="absolute top-[7%] left-1/2 h-[56%] -translate-x-1/2 drop-shadow-lg" />
    </span>
  );
}

/** A lesson or quiz as a picture tile. `wide` for the last tile of an uneven row. */
export function StepTile({ step, index, next, score, wide, shaking, onTap, className = '' }: { step: Step; index: number; next?: boolean; score?: number | null; wide?: boolean; shaking?: boolean; onTap: () => void; className?: string }) {
  const { t } = useText();
  const quiz = step.kind === 'QUIZ';
  const locked = !step.open;
  return (
    <button type="button" aria-disabled={locked} aria-current={next ? 'step' : undefined} onClick={onTap}
      className={`press relative block overflow-hidden rounded-2xl text-left text-white ${wide ? 'aspect-[2.1]' : 'aspect-[4/5]'} ${next ? 'tile-next' : ''} ${shaking ? 'shake' : ''} ${className}`}>
      <Art title={step.title} quiz={quiz} index={index} />
      {locked && <span aria-hidden className="absolute inset-0 bg-[#060d1b]/45" />}
      <span className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full ${step.done ? 'bg-[#f2b544] text-[#3b2800]' : locked ? 'bg-black/45' : 'bg-white text-[#bf0a30]'}`}><Icon name={step.done ? 'check' : locked ? 'lock' : 'play'} size={16} /></span>
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-3 pt-9 pb-3">
        <span className="line-clamp-2 leading-snug font-bold break-words">{step.title}</span>
        <span className="mt-0.5 block truncate text-xs text-white/80">{quiz ? (score != null ? t('Best score {n}%', { n: score }) : t('Quiz')) : step.passage ?? t('Lesson')}<span className="sr-only"> · {step.done ? t('Done') : locked ? t('Locked') : ''}</span></span>
      </span>
    </button>
  );
}
