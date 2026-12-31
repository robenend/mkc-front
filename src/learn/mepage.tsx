import { useState } from 'react';
import { Me } from './api';
import { Connect } from './connect';
import { Face } from './home';
import { Icon, LanguageList, useText } from './kit';
import { applyTheme, savedTheme, tick } from './telegram';
import { Lang } from './text';

/** Their own page: what they have done, badges, language and colours. */
export function MePage({ me, lang, setLang, onConnected }: { me: Me; lang: Lang; setLang: (l: Lang) => void; onConnected: (me: Me) => void }) {
  const { t } = useText();
  const [theme, setTheme] = useState(savedTheme);
  const s = me.stats;
  const badges = [
    { name: t('First lesson'), icon: 'book', have: s.lessons > 0 },
    { name: t('First quiz'), icon: 'check', have: s.quizzes > 0 },
    { name: t('All answers right'), icon: 'star', have: s.perfect > 0 },
    { name: t('A whole week'), icon: 'calendar', have: s.weeks > 0 },
    { name: t('Ten lessons'), icon: 'book', have: s.lessons >= 10 },
    { name: t('A whole class'), icon: 'home', have: s.classes > 0 },
  ] as const;
  return (
    <>
      <header className="flex items-center gap-4"><Face name={me.name} size="h-18 w-18 text-3xl" /><div className="min-w-0"><h1 className="text-2xl font-bold break-words">{me.name}</h1><p className="text-soft">{me.church}</p></div></header>
      <dl className="grid grid-cols-3 gap-3 text-center">
        {([[s.lessons, 'Lessons'], [s.quizzes, 'Quizzes'], [s.weeks, 'Weeks']] as const).map(([n, label]) => <div key={label} className="flex flex-col-reverse rounded-3xl bg-card px-2 py-4"><dt className="text-sm text-soft">{t(label)}</dt><dd className="text-3xl font-bold tabular-nums">{n}</dd></div>)}
      </dl>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t('Badges')}</h2>
        <ul className="grid grid-cols-3 gap-3">
          {badges.map((b) => (
            <li key={b.name} className="flex flex-col items-center gap-2 rounded-3xl bg-card px-2 py-4 text-center">
              <span className={`flex h-14 w-14 items-center justify-center rounded-full ${b.have ? 'badge text-[#3b2800]' : 'border-2 border-dashed border-line text-soft'}`}><Icon name={b.have ? b.icon : 'lock'} size={b.have ? 24 : 18} /></span>
              <span className={`text-xs leading-snug font-semibold ${b.have ? '' : 'text-soft'}`}>{b.name}<span className="sr-only">{b.have ? '' : ` · ${t('Locked')}`}</span></span>
            </li>
          ))}
        </ul>
      </section>
      {!me.connected && <div className="rounded-3xl bg-card p-5"><Connect small onConnected={onConnected} /></div>}
      <section className="space-y-3"><h2 className="text-lg font-bold">{t('Language')}</h2><LanguageList lang={lang} setLang={(l) => { tick(); setLang(l); }} /></section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t('Colours')}</h2>
        <div className="grid grid-cols-2 gap-2">
          {(['dark', 'light'] as const).map((x) => <button key={x} type="button" aria-pressed={theme === x} onClick={() => { tick(); applyTheme(x, true); setTheme(x); }} className={`press flex min-h-13 items-center justify-center gap-2 rounded-2xl border-2 font-semibold ${theme === x ? 'border-accent bg-tint' : 'border-line'}`}><Icon name={x === 'dark' ? 'moon' : 'sun'} size={18} /> {t(x === 'dark' ? 'Dark' : 'Light')}</button>)}
        </div>
      </section>
    </>
  );
}
