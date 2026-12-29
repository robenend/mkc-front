import { useState } from 'react';
import { ErrorState } from '../../components/ui';
import { api, useApi } from '../../lib/api';
import { FormAlert, SubmitButton, useSubmit, useToast } from '../../components/feedback';
import { useAuth } from '../../lib/auth';
import { Lang, LANGUAGES, useT } from '../../lib/i18n';
import { Field, FieldGroups } from './fields';
import { MIcon } from './ManageLayout';
import { PageHeader, Panel } from './kit';
import { TranslationSettings } from './TranslationSettings';
import { LangTab, TranslationTabs } from './Translations';
import { SettingsSkeleton } from './skeletons';

/**
 * Each group is saved on its own under its settings key. Groups with `fields` use the shared field editors;
 * the language group has its own small control below.
 */
const GROUPS: { key: string; title: string; description: string; icon: string; fields: Field[] }[] = [
  {
    key: 'organization', icon: 'branches', title: 'Church', description: 'Name, service times, beliefs, history and location of this congregation.',
    fields: [
      { name: 'name', label: 'Church name', type: 'text', required: true },
      { name: 'shortName', label: 'Short name', type: 'text', help: 'Shown in the header on small screens.' },
      { name: 'denomination', label: 'Denomination', type: 'text' },
      { name: 'tagline', label: 'Tagline', type: 'text' },
      { name: 'serviceTimes', label: 'Service times', type: 'schedule', section: 'Service times', help: 'Shown on the home page and in the footer.' },
      { name: 'parentName', label: 'Part of', type: 'text', section: 'Wider church', help: 'The denomination this congregation belongs to. Leave empty to hide.' },
      { name: 'parentUrl', label: 'Wider church website', type: 'url', section: 'Wider church' },
      { name: 'vision', label: 'Vision', type: 'textarea', section: 'Identity' },
      { name: 'mission', label: 'Mission', type: 'textarea', section: 'Identity' },
      { name: 'beliefs', label: 'Beliefs', type: 'stringlist', section: 'Identity' },
      { name: 'origins', label: 'Origins and growth', type: 'longtext', section: 'History' },
      { name: 'history', label: 'Church history', type: 'longtext', section: 'History' },
      { name: 'leadershipStructure', label: 'Leadership and organizational structure', type: 'longtext', section: 'History' },
      { name: 'address', label: 'Church address', type: 'text', section: 'Location and contact' },
      { name: 'phone', label: 'Phone', type: 'text', section: 'Location and contact', placeholder: '+251 11 000 0000' },
      { name: 'altPhone', label: 'Second phone', type: 'text', section: 'Location and contact', placeholder: 'Optional' },
      { name: 'email', label: 'Email', type: 'email', section: 'Location and contact' },
      { name: 'altEmail', label: 'Second email', type: 'email', section: 'Location and contact', placeholder: 'Optional' },
      { name: 'poBox', label: 'P.O. Box', type: 'text', section: 'Location and contact', placeholder: 'e.g. 24227' },
      { name: 'officeHours', label: 'Office hours', type: 'text', section: 'Location and contact' },
      { name: 'latitude', label: 'Latitude', type: 'number', section: 'Location and contact', help: 'For the map on the contact page.' },
      { name: 'longitude', label: 'Longitude', type: 'number', section: 'Location and contact' },
    ],
  },
  {
    key: 'homepage', icon: 'dashboard', title: 'Homepage', description: 'Hero, scripture verse, pastor\'s message, about section and counters.',
    fields: [
      { name: 'heroTitle', label: 'Hero title', type: 'text', help: 'Defaults to the church name.' },
      { name: 'heroSubtitle', label: 'Hero subtitle', type: 'textarea' },
      { name: 'heroImageUrl', label: 'Hero image', type: 'media', accept: 'image' },
      { name: 'heroImageAlt', label: 'Hero image description', type: 'text' },
      { name: 'heroVerse', label: 'Scripture verse', type: 'textarea', help: 'Shown in the hero. Clear it to hide.' },
      { name: 'heroVerseRef', label: 'Verse reference', type: 'text', placeholder: 'e.g. 1 Corinthians 3:11' },
      { name: 'historySummary', label: 'History summary', type: 'textarea', section: 'About us' },
      { name: 'aboutImageUrl', label: 'About image', type: 'media', accept: 'image', section: 'About us', help: 'A photo of the church or congregation.' },
      { name: 'stats', label: 'Counters', type: 'stats', section: 'About us', help: 'Up to 4, e.g. "500+ Members", "1998 Founded". Leave empty to show live counts of ministries, sermons, events and staff.' },
      { name: 'presidentName', label: 'Pastor\'s name', type: 'text', section: 'Pastor\'s message' },
      { name: 'presidentTitle', label: 'Job title', type: 'text', section: 'Pastor\'s message', help: 'e.g. Senior Pastor' },
      { name: 'presidentPhotoUrl', label: 'Photo', type: 'media', accept: 'image', section: 'Pastor\'s message' },
      { name: 'presidentMessage', label: 'Message', type: 'longtext', section: 'Pastor\'s message' },
      { name: 'presidentVideoUrl', label: 'Video (YouTube or Vimeo link)', type: 'url', section: 'Pastor\'s message', help: 'Optional. Shown beside the message.' },
      { name: 'givingCallToAction', label: 'Giving call to action', type: 'textarea', section: 'Giving' },
    ],
  },
  { key: 'navigation', icon: 'menu', title: 'Navigation', description: 'Extra links in the main menu.', fields: [{ name: 'extraLinks', label: 'Extra menu links', type: 'links' }] },
  {
    key: 'footer', icon: 'list', title: 'Footer', description: 'Footer text and link columns. Contact details and social icons are added automatically.',
    fields: [
      { name: 'text', label: 'About text', type: 'textarea', help: 'One or two sentences under the logo.' },
      { name: 'columns', label: 'Link columns', type: 'linkcolumns', help: 'Up to 3 columns. Until you add one, the footer shows default "Explore" and "Get involved" links.' },
    ],
  },
  {
    key: 'social', icon: 'link', title: 'Social media', description: 'Official social media accounts, shown as icons in the footer and on the home page.',
    fields: [{ name: 'links', label: 'Profiles', type: 'socialprofiles' }],
  },
  {
    key: 'giving', icon: 'donations', title: 'Giving', description: 'General giving instructions. Payment provider keys are set on the server, not here.',
    fields: [
      { name: 'defaultCurrency', label: 'Default currency', type: 'text', required: true },
      { name: 'instructions', label: 'Bank transfer and other giving instructions', type: 'longtext' },
    ],
  },
  {
    key: 'privacy', icon: 'audit', title: 'Privacy', description: 'Privacy policy shown at /privacy.',
    fields: [{ name: 'lastUpdated', label: 'Last updated', type: 'text', help: 'e.g. 15 December 2026' }, { name: 'policy', label: 'Privacy policy', type: 'longtext' }],
  },
  {
    key: 'localization', icon: 'globe', title: 'Language', description: 'Which interface languages the church offers on the website and in the management area, and which one visitors see first.',
    fields: [],
  },
  // Its own form (TranslationSettings.tsx), for super administrators.
  { key: 'translation', icon: 'send', title: 'Translation', description: '', fields: [] },
  {
    key: 'theme', icon: 'image', title: 'Brand', description: 'Logo and main colour.',
    fields: [
      { name: 'logoUrl', label: 'Logo', type: 'media', accept: 'image', help: 'For light backgrounds (header). Defaults to the Meserete Kristos Church logo.' },
      { name: 'logoLightUrl', label: 'Logo for dark backgrounds', type: 'media', accept: 'image', help: 'Used in the footer. Defaults to the white version of the MKC logo.' },
      { name: 'primaryColor', label: 'Primary colour', type: 'text', help: 'Hex colour. Default #bf0a30 (MKC crimson). Choose a dark colour so white text stays readable.' },
      { name: 'secondaryColor', label: 'Secondary colour', type: 'text', help: 'Hex colour. Default #00152f (MKC navy), used for the top bar and footer.' },
    ],
  },
];

type Group = (typeof GROUPS)[number];
type Localization = { defaultLanguage: Lang; languages: Lang[] };

const ALL_LANGS = LANGUAGES.map((l) => l.code);

/** Fills in missing or inconsistent language settings so the form always starts valid. */
function normalizeLocalization(v: Partial<Localization> | undefined): Localization {
  const languages = ALL_LANGS.filter((c) => (v?.languages?.length ? v.languages : ALL_LANGS).includes(c));
  const defaultLanguage = v?.defaultLanguage && languages.includes(v.defaultLanguage) ? v.defaultLanguage : languages[0];
  return { defaultLanguage, languages };
}

export default function Settings() {
  const { t } = useT();
  const { me } = useAuth();
  const groups = GROUPS.filter((g) => g.key !== 'translation' || me?.role === 'SUPER_ADMIN');
  const { data, error, loading, reload } = useApi<Record<string, any>>('/manage/settings');
  const [active, setActive] = useState(GROUPS[0].key);
  if (loading) return <SettingsSkeleton />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;
  const group = GROUPS.find((g) => g.key === active)!;
  return (
    <div>
      <PageHeader title={t('Settings')} description={t('Church details, website content, language and brand. Each section is saved separately.')} />
      <div className="grid min-w-0 flex-1 content-start lg:grid-cols-[15rem_minmax(0,1fr)] lg:content-stretch">
        {/* Wide screens: section list on the left. Narrow screens: a horizontal scrolling row. */}
        <nav aria-label={t('Settings sections')} className="min-w-0 overflow-x-auto border-slate-200 p-3 [scrollbar-width:none] max-lg:border-b lg:overflow-visible lg:border-r">
          <ul role="tablist" aria-orientation="horizontal" className="flex gap-1 lg:sticky lg:top-[5.75rem] lg:flex-col lg:gap-0.5">
            {groups.map((g) => {
              const on = g.key === active;
              return (
                <li key={g.key} className="shrink-0">
                  <button type="button" role="tab" aria-selected={on} onClick={() => setActive(g.key)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium whitespace-nowrap transition-colors ${on ? 'bg-brand-50 text-ink-900' : 'text-slate-600 hover:bg-slate-50 hover:text-ink-900'}`}>
                    <MIcon name={g.icon} size={16} className={on ? 'text-brand-700' : 'text-slate-400'} />
                    <span className="min-w-0 truncate">{t(g.title)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        {active === 'translation' ? <TranslationSettings /> : <SettingsGroup key={active} group={group} initial={data[active] ?? {}} onSaved={reload} />}
      </div>
    </div>
  );
}

function SettingsGroup({ group, initial, onSaved }: { group: Group; initial: Record<string, any>; onSaved: () => void }) {
  const { can } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [values, setValues] = useState<Record<string, any>>(() => (group.key === 'localization' ? normalizeLocalization(initial) : initial));
  const { run, pending, error, setError, fieldErrors } = useSubmit();
  const editable = can('settings', 'update');
  const [langTab, setLangTab] = useState<LangTab>('original');
  const original = langTab === 'original';
  async function save() {
    const ok = await run(() => api(`/manage/settings/${group.key}`, { method: 'PUT', json: values }));
    if (ok) {
      toast.success(t('{section} settings saved. The website updates within a minute.', { section: t(group.title) }));
      onSaved();
    }
  }
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  return (
    <form className="flex min-w-0 flex-col" onSubmit={(e) => { e.preventDefault(); void save(); }} aria-busy={pending}>
      <TranslationTabs path="settings" id={group.key} fields={group.fields} tab={langTab} onTab={setLangTab} editable={editable} mayShow={editable} version={initial} />
      <div hidden={!original} className="space-y-3 px-5 pt-5 empty:hidden sm:px-6">
        <FormAlert error={hasFieldErrors ? t('Please correct the highlighted fields below.') : error} onDismiss={() => setError(null)} />
        {!editable && <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">{t('You can view these settings but not change them.')}</p>}
      </div>
        <fieldset hidden={!original} disabled={!editable || pending} className="min-w-0">
          {group.key === 'localization' ? (
            <Panel title={t(group.title)} description={t(group.description)}>
              <LanguageSettings value={values as Localization} onChange={(v) => setValues(v)} errors={fieldErrors} />
            </Panel>
          ) : (
            <FieldGroups first={{ title: group.title, icon: group.icon, text: group.description }} fields={group.fields} values={values} setValue={(k, v) => setValues((p) => ({ ...p, [k]: v }))} errors={fieldErrors} />
          )}
        </fieldset>
        {/* Stays at the bottom of the window on long groups, so Save is always in reach. */}
        {editable && original && (
          <div className="sticky bottom-0 z-10 mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 sm:px-6 lg:rounded-br-2xl">
            <p className="text-xs text-slate-500">{t('Changes appear on the website within a minute.')}</p>
            <SubmitButton pending={pending} pendingLabel={t('Saving…')}>{t('Save changes')}</SubmitButton>
          </div>
        )}
    </form>
  );
}

/** Languages offered (at least one) and the default language (always one of those offered). */
function LanguageSettings({ value, onChange, errors }: { value: Localization; onChange: (v: Localization) => void; errors: Record<string, string> }) {
  const { t } = useT();
  const toggle = (code: Lang, on: boolean) => {
    const languages = ALL_LANGS.filter((c) => (c === code ? on : value.languages.includes(c)));
    if (languages.length === 0) return;
    onChange({ languages, defaultLanguage: languages.includes(value.defaultLanguage) ? value.defaultLanguage : languages[0] });
  };
  const offered = LANGUAGES.filter((l) => value.languages.includes(l.code));
  const langError = errors.languages;
  const defaultError = errors.defaultLanguage;
  return (
    <div className="space-y-8">
      <fieldset className="min-w-0">
        <legend className="font-display text-base font-semibold text-ink-900">{t('Languages offered')}</legend>
        <p className="mt-0.5 text-sm text-slate-500">{t('Visitors and staff can switch between these. At least one must stay on.')}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {LANGUAGES.map((l) => {
            const on = value.languages.includes(l.code);
            const last = on && value.languages.length === 1;
            return (
              <label key={l.code} title={last ? t('At least one language must be offered.') : undefined}
                className={`flex items-center gap-3 rounded-lg border p-3 transition-colors ${on ? 'border-brand-700/30 bg-brand-50/40' : 'border-slate-200 bg-white hover:border-slate-300'} ${last ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                <input type="checkbox" checked={on} disabled={last} onChange={(e) => toggle(l.code, e.target.checked)} className="shrink-0" />
                <span className="min-w-0">
                  <span lang={l.code} className="block truncate text-sm font-semibold text-ink-900">{l.name}</span>
                  <span className="block truncate text-xs text-slate-500">{l.hint ?? 'English'}</span>
                </span>
              </label>
            );
          })}
        </div>
        {langError && <p className="mt-2 text-sm text-red-700">{t(langError)}</p>}
      </fieldset>
      <fieldset className="min-w-0 border-t border-slate-100 pt-6">
        <legend className="sr-only">{t('Default language')}</legend>
        <p className="font-display text-base font-semibold text-ink-900" aria-hidden>{t('Default language')}</p>
        <p className="mt-0.5 text-sm text-slate-500">{t('Shown to visitors until they choose a language themselves. Only languages offered can be chosen.')}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {offered.map((l) => {
            const on = value.defaultLanguage === l.code;
            return (
              <label key={l.code} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${on ? 'border-brand-700/40 bg-brand-50/50 ring-1 ring-brand-700/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input type="radio" name="defaultLanguage" checked={on} onChange={() => onChange({ ...value, defaultLanguage: l.code })} className="shrink-0" />
                <span lang={l.code} className="min-w-0 truncate text-sm font-semibold text-ink-900">{l.name}</span>
                {on && <span className="ml-auto shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[0.6875rem] font-semibold text-brand-700 ring-1 ring-brand-700/20">{t('Default')}</span>}
              </label>
            );
          })}
        </div>
        {defaultError && <p className="mt-2 text-sm text-red-700">{t(defaultError)}</p>}
      </fieldset>
      <p className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <MIcon name="info" size={15} className="mt-px shrink-0 text-sky-600" />
        <span>{t('Each person can still pick their own language on this browser from the language menu or under Your account. Content you write, such as sermons and news, is shown in their language once it has a checked translation.')}</span>
      </p>
    </div>
  );
}
