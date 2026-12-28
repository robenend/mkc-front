import { CSSProperties, useLayoutEffect, useRef } from 'react';
import { useI18n } from '../lib/i18n';

const MIN_HEIGHT = 288;

/** Place in the cross, colour, and the way from there to the dot's place on the circle. */
const DOTS = [
  { x: 50, y: 20, fill: '#ec1d3a', from: ['0.0px', '-10.0px'] },
  { x: 33, y: 37, fill: '#e09e1f', from: ['51.6px', '-7.0px'] },
  { x: 50, y: 37, fill: '#ec1d3a', from: ['34.6px', '33.0px'] },
  { x: 67, y: 37, fill: '#002868', from: ['-17.0px', '53.0px'] },
  { x: 50, y: 54, fill: '#ec1d3a', from: ['-34.6px', '16.0px'] },
  { x: 50, y: 71, fill: '#ec1d3a', from: ['-34.6px', '-41.0px'] },
];

/**
 * Shown while a whole public page waits for its content (sections inside a page use the `Loading` skeleton).
 * Scattered dots in the church colours swirl in, form a cross, then spread out again. Sits in the middle of the
 * empty area under the top menu, after a short delay so fast pages do not flash it.
 * index.html holds its styles and a copy of the drawing, shown while the site itself is loading.
 */
export function BrandLoader({ label }: { label?: string }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      el.style.marginTop = '';
      const top = el.getBoundingClientRect().top + window.scrollY;
      const start = document.querySelector('header')?.getBoundingClientRect().bottom ?? top;
      el.style.marginTop = `${start - top}px`;
      el.style.minHeight = `${Math.max(MIN_HEIGHT, window.innerHeight - start)}px`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);

  return (
    <div ref={ref} role="status" aria-live="polite" style={{ minHeight: MIN_HEIGHT }} className="brand-loader flex w-full flex-col items-center justify-center gap-6">
      <svg viewBox="0 0 100 100" className="h-24 w-24 overflow-visible sm:h-28 sm:w-28" aria-hidden>
        <g className="brand-loader-dots">
          {DOTS.map((d) => (
            <circle key={`${d.x}-${d.y}`} className="brand-loader-dot" cx={d.x} cy={d.y} r="7.5" fill={d.fill} style={{ '--x': d.from[0], '--y': d.from[1] } as CSSProperties} />
          ))}
        </g>
      </svg>
      <p className={label ? 'font-display text-sm font-medium text-slate-500' : 'sr-only'}>{label ?? t('loading')}</p>
    </div>
  );
}
