import { useState } from 'react';
import { Link } from 'react-router';
import { Me } from './api';
import { Tile } from './art';
import { Connect } from './connect';
import { Face } from './home';
import { Bar, Icon, LanguageList, Sheet, useText } from './kit';
import { applySize, applyTheme, savedSize, savedTheme, Theme, tick } from './telegram';
import { Lang, LANGS } from './text';

const THEMES: { value: Theme; label: string }[] = [{ value: 'auto', label: 'Same as Telegram' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }];
const SIZE_NAMES = ['Normal', 'Large', 'Largest'];

/** Their own page: what they have done, badges and settings. */
export function MePage({ me, lang, setLang, onConnected }: { me: Me; lang: Lang; setLang: (l: Lang) => void; onConnected: (me: Me) => void }) {
  const { t } = useText();
  const [theme, setTheme] = useState(savedTheme);
  const [size, setSize] = useState(savedSize);
  const [sheet, setSheet] = useState<'' | 'lang' | 'theme' | 'size'>('');
  const s = me.stats;
  const badges = [
    { name: t('First lesson'), icon: 'open', have: s.lessons > 0, colour: 0 }, { name: t('First quiz'), icon: 'check', have: s.quizzes > 0, colour: 1 },
    { name: t('All answers right'), icon: 'star', have: s.perfect > 0, colour: 3 }, { name: t('A whole week'), icon: 'calendar', have: s.weeks > 0, colour: 2 },
    { name: t('Ten lessons'), icon: 'book', have: s.lessons >= 10, colour: 4 }, { name: t('A whole class'), icon: 'home', have: s.classes > 0, colour: 0 },
  ] as const;
  const setting = (key: 'lang' | 'theme' | 'size', label: string, value: string) => (
    <button type="button" onClick={() => setSheet(key)} className="press flex min-h-12 w-full items-center justify-between gap-4 text-left"><span className="font-medium">{t(label)}</span><span className="truncate text-soft">{value}</span></button>
  );
  const choice = (label: string, on: boolean, pick: () => void) => (
    <button key={label} type="button" aria-pressed={on} onClick={() => { tick(); pick(); setSheet(''); }} className={`press flex min-h-12 w-full items-center justify-between rounded-[0.9375rem] border-2 px-4 text-left font-semibold ${on ? 'border-accent bg-tint' : 'border-line'}`}>{t(label)}{on && <span className="text-accent"><Icon name="check" /></span>}</button>
  );
  return (
    <>
      <header className="flex items-center gap-3"><Face name={me.name} size="h-13 w-13 rounded-[1.0625rem] text-xl" /><div className="min-w-0"><h1 className="text-lg leading-tight font-bold break-words">{me.name}</h1><p className="truncate text-[0.8125rem] text-soft">{me.groups.join(', ') || me.church}</p></div></header>
      <dl className="flex rounded-[1.25rem] bg-card p-4">
        {([[s.lessons, 'lessons'], [s.quizzes, 'quizzes passed'], [s.classes, 'classes finished']] as const).map(([n, label]) => <div key={label} className="flex flex-1 flex-col-reverse justify-end pr-2"><dt className="text-xs text-soft">{t(label)}</dt><dd className="text-[1.375rem] leading-tight font-bold tabular-nums">{n}</dd></div>)}
      </dl>
      {me.classes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-[0.9375rem] font-semibold">{t('My classes')}</h2>
          <ul className="divide-y divide-line rounded-[1.25rem] bg-card px-3.5">
            {me.classes.map((c) => (
              <li key={c.id}><Link to={`/learn/${c.id}`} className={`c${c.colour} press flex min-h-14 items-center gap-3 py-2`}>
                <Tile title={c.title} size="h-9 w-9 rounded-xl" /><span className="line-clamp-2 min-w-0 flex-1 leading-snug font-semibold break-words">{c.title}</span>
                <span className="w-16 shrink-0"><Bar percent={c.percent} label={c.title} /></span><span className="w-13 shrink-0 text-right text-[0.8125rem] text-soft tabular-nums">{t('{done} of {total}', { done: c.finished, total: c.total })}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-[0.9375rem] font-semibold">{t('Badges, {n} of {total}', { n: badges.filter((b) => b.have).length, total: badges.length })}</h2>
        <ul className="grid grid-cols-3 gap-y-4 rounded-[1.25rem] bg-card px-2 py-4 min-[380px]:grid-cols-6">
          {badges.map((b) => (
            <li key={b.name} className={`c${b.colour} flex flex-col items-center gap-1.5 text-center text-[0.6875rem] leading-tight ${b.have ? '' : 'text-soft'}`}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-[0.8125rem] ${b.have ? 'bg-c-bg text-c-fg' : 'border-[1.5px] border-dashed border-line'}`}>{b.have && <Icon name={b.icon} size={19} />}</span>
              <span className="px-0.5">{b.name}{!b.have && <span className="sr-only"> · {t('Locked')}</span>}</span>
            </li>
          ))}
        </ul>
      </section>
      {!me.connected && <div className="rounded-[1.25rem] bg-card p-4"><Connect small onConnected={onConnected} /></div>}
      <section className="space-y-2">
        <h2 className="text-[0.9375rem] font-semibold">{t('Settings')}</h2>
        <div className="divide-y divide-line rounded-[1.25rem] bg-card px-3.5">
          {setting('lang', 'Language', LANGS.find((l) => l.code === lang)!.name)}
          {setting('theme', 'Colours', t(THEMES.find((x) => x.value === theme)!.label))}
          {setting('size', 'Text size', t(SIZE_NAMES[size]))}
        </div>
      </section>
      <Sheet open={sheet === 'lang'} onClose={() => setSheet('')} title={t('Language')}><LanguageList lang={lang} setLang={(l) => { tick(); setLang(l); setSheet(''); }} /></Sheet>
      <Sheet open={sheet === 'theme'} onClose={() => setSheet('')} title={t('Colours')}><div className="space-y-2">{THEMES.map((x) => choice(x.label, x.value === theme, () => { applyTheme(x.value, true); setTheme(x.value); }))}</div></Sheet>
      <Sheet open={sheet === 'size'} onClose={() => setSheet('')} title={t('Text size')}><div className="space-y-2">{SIZE_NAMES.map((x, i) => choice(x, i === size, () => { applySize(i, true); setSize(i); }))}</div></Sheet>
    </>
  );
}
