import { useT } from '../lib/i18n';
/**
 * "Powered by Plexsol Technologies" credit. The mark is drawn inline (from
 * plexsol.com's logo); the wordmark is their white PNG, darkened with a CSS
 * filter when the credit sits on a light background.
 */
export function PoweredBy({ tone = 'dark', className = '' }: { tone?: 'dark' | 'light'; className?: string }) {
  const onDark = tone === 'dark';
  const { t } = useT();
  return (
    <a
      href="https://plexsol.com"
      target="_blank"
      rel="noopener"
      aria-label="Powered by Plexsol Technologies"
      title="Plexsol Technologies"
      className={`group inline-flex items-center gap-2 text-xs transition-colors ${
        onDark ? 'text-white/45 hover:text-white/80' : 'text-slate-400 hover:text-slate-600'
      } ${className}`}
    >
      <span aria-hidden="true">{t('Powered by')}</span>
      <span aria-hidden="true" className="inline-flex items-center gap-[0.3rem] opacity-80 transition-opacity group-hover:opacity-100">
        <svg viewBox="0 0 160 206.5" className="h-3.5 w-auto">
          <g fill="#F15B2A">
            <path d="M0 87H72.5V134A72.5 72.5 0 0 1 0 206.5Z" />
            <path d="M84 0.04A75.5 75.5 0 1 1 84 149.96Z" />
          </g>
        </svg>
        <img
          src="/brand/plexsol-wordmark.png"
          alt=""
          width={647}
          height={176}
          loading="lazy"
          className={`h-3 w-auto ${onDark ? '' : 'brightness-0 opacity-70'}`}
        />
      </span>
    </a>
  );
}
