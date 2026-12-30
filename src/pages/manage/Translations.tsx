import { useEffect, useState } from 'react';
import { ErrorState } from '../../components/ui';
import { Spinner, SubmitButton, useAction, useToast } from '../../components/feedback';
import { api, useApi } from '../../lib/api';
import { Lang, LANGUAGES, TFn, useT } from '../../lib/i18n';
import { useLanguages } from '../../lib/site';
import { Select } from '../../components/Select';
import { Pill } from './cells';
import { useConfirm } from './confirm';
import { Field } from './fields';
import { MIcon } from './ManageLayout';

/** Management pages whose texts can be translated (see TEXTS in the API's translations/texts.ts). */
const TRANSLATED_PATHS = ['sermons', 'events', 'news', 'ministries', 'campaigns', 'staff', 'speakers', 'sermon-categories', 'news-categories', 'branches'];
const TRANSLATED_SETTINGS = ['organization', 'homepage', 'navigation', 'footer', 'privacy'];
export const canTranslate = (path: string, id: string) => (path === 'study' ? true : path === 'settings' ? TRANSLATED_SETTINGS.includes(id) : TRANSLATED_PATHS.includes(path));

interface Translation { texts: Record<string, string>; checked: boolean; outdated: string[]; updatedAt: string }
interface TranslationData { original: Lang; services?: { id: string; name: string }[]; byHand?: string[]; texts: { path: string; text: string }[]; translations: Partial<Record<Lang, Translation>> }

const nameOf = (lang: Lang) => LANGUAGES.find((l) => l.code === lang)!.name;

/** `original` shows the record's own form; a language shows its translation. */
export type LangTab = 'original' | Lang;

/**
 * Language tabs for a record or settings group, with the translation editors under them.
 * Editors stay in the page once opened, so changing tabs never loses what was typed.
 */
export function TranslationTabs({ path, id, fields, tab, onTab, editable, mayShow, version, describe }: {
  path: string; id: string; fields: Field[]; tab: LangTab; onTab: (t: LangTab) => void; editable: boolean;
  /** Whether this person may change what the website shows. */
  mayShow: boolean;
  /** Changes when the original is saved, to load its new texts. */
  version: unknown;
  /** Where a text belongs, for records without a plain list of fields. */
  describe?: (path: string) => { label: string; order: number };
}) {
  const { t } = useT();
  const offered = useLanguages();
  const action = useAction();
  const { data, error, reload, setData } = useApi<TranslationData>(canTranslate(path, id) ? `/manage/translations/${path}/${id}` : null);
  const [opened, setOpened] = useState<Lang[]>([]);
  useEffect(() => { void reload(); }, [version, reload]);
  if (error && !data) return tab === 'original' ? null : <ErrorState error={error} onRetry={reload} />;
  if (!data) return null;
  const others = offered.filter((l) => l.code !== data.original);
  if (!others.length || !data.texts.length) return null;

  const tabBtn = (value: LangTab, label: string, lang: Lang, note: React.ReactNode) => (
    <button key={value} type="button" role="tab" aria-selected={tab === value}
      onClick={() => { if (value !== 'original' && !opened.includes(value)) setOpened([...opened, value]); onTab(value); }}
      className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors ${tab === value ? 'border-brand-700 text-ink-900' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-ink-900'}`}>
      <span lang={lang}>{label}</span>{note}
    </button>
  );
  const status = (tr?: Translation) => !tr ? <span className="text-xs text-slate-400">{t('Not translated')}</span>
    : !tr.checked ? <Pill tone="amber">{t('Draft')}</Pill>
    : tr.outdated.length ? <Pill tone="red">{t('Needs updating')}</Pill>
    : <Pill tone="green">{t('Checked')}</Pill>;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-slate-200 px-3 sm:px-4">
        <div role="tablist" aria-label={t('Languages')} className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]">
          {tabBtn('original', nameOf(data.original), data.original, <span className="text-xs text-slate-400">{t('Original')}</span>)}
          {others.map((l) => tabBtn(l.code, l.name, l.code, status(data.translations[l.code])))}
        </div>
        {tab === 'original' && editable && (
          <label className="flex items-center gap-2 py-2 text-xs text-slate-500">
            {t('Written in')}
            <Select variant="pill" aria-label={t('Written in')} value={data.original} disabled={!!action.pending}
              onChange={(lang) => void action.run('original', async () => setData(await api<TranslationData>(`/manage/translations/${path}/${id}/original`, { method: 'PUT', json: { lang } })), t('Language of the original saved'))}
              options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))} />
          </label>
        )}
      </div>
      {others.filter((l) => opened.includes(l.code) || tab === l.code).map((l) => (
        <div key={l.code} hidden={tab !== l.code}>
          <Editor url={`/manage/translations/${path}/${id}/${l.code}`} lang={l.code} data={data} fields={fields} describe={describe} editable={editable} mayShow={mayShow} onSaved={setData} />
        </div>
      ))}
    </>
  );
}

const PARTS: Record<string, string> = { title: 'Title', text: 'Text', label: 'Label' };
/** "focusAreas.0.title" → "Focus areas 1 · Title". */
function labelOf(path: string, fields: Field[], t: TFn) {
  const [head, ...rest] = path.split('.');
  let label = t(fields.find((f) => f.name === head)?.label ?? head);
  for (const part of rest) label += /^\d+$/.test(part) ? ` ${Number(part) + 1}` : PARTS[part] ? ` · ${t(PARTS[part])}` : ' ·';
  return label;
}

/** The original and its translation side by side. */
function Editor({ url, lang, data: source, fields, describe, editable, mayShow, onSaved }: {
  url: string; lang: Lang; data: TranslationData; fields: Field[]; describe?: (path: string) => { label: string; order: number }; editable: boolean; mayShow: boolean; onSaved: (d: TranslationData) => void;
}) {
  const { t } = useT();
  const action = useAction();
  const confirm = useConfirm();
  const data = describe ? { ...source, texts: [...source.texts].sort((a, b) => describe(a.path).order - describe(b.path).order) } : source;
  const labelFor = (path: string) => describe?.(path).label ?? labelOf(path, fields, t);
  const saved = data.translations[lang];
  const [edits, setEdits] = useState<Record<string, string>>({});
  const value = (path: string) => edits[path] ?? saved?.texts[path] ?? '';
  const dirty = data.texts.some(({ path }) => value(path) !== (saved?.texts[path] ?? ''));
  const done = data.texts.filter(({ path }) => value(path).trim()).length;
  // Something on the website may only be changed by people with publishing rights, translations included.
  const services = data.services ?? [];
  const [chosen, setChosen] = useState<string | null>(() => { try { return localStorage.getItem('translate-service'); } catch { return null; } });
  const service = services.find((s) => s.id === chosen) ?? services[0];
  const toast = useToast();
  /** Texts being translated by the service: how many of how many. */
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  /** Texts where the service's lines could not all be used. */
  const [kept, setKept] = useState<Record<string, boolean>>({});
  const byHand = (path: string) => !!data.byHand?.includes(path);
  const waiting = data.texts.filter(({ path }) => !byHand(path) && (!value(path).trim() || (saved?.outdated.includes(path) && edits[path] === undefined))).map((x) => x.path);
  const locked = !editable || (!!saved?.checked && !mayShow);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** Fills in machine translations as unsaved text; a person still corrects and saves them. */
  async function suggest(paths: string[]) {
    let next = 0;
    let done = 0;
    let failed = false;
    setProgress({ done, total: paths.length });
    const worker = async () => {
      while (!failed && next < paths.length) {
        const path = paths[next++];
        try {
          const r = await api<{ text: string; kept: boolean }>(`${url}/suggest`, { method: 'POST', json: { path, service: service?.id } });
          const original = data.texts.find((x) => x.path === path)?.text;
          if (r.text !== original) setEdits((p) => ({ ...p, [path]: r.text }));
          setKept((p) => ({ ...p, [path]: r.kept }));
          setProgress({ done: ++done, total: paths.length });
        } catch (e) {
          if (!failed) toast.error(e);
          failed = true;
        }
      }
    };
    await Promise.all([worker(), worker()]);
    setProgress(null);
    if (!failed) toast.info(t('Translated by {service}. Read and correct it before saving.', { service: service?.name }));
  }
  async function save(checked: boolean) {
    const texts = Object.fromEntries(data.texts.map(({ path }) => [path, value(path)]));
    const ok = await action.run(checked ? 'checked' : 'draft', async () => {
      onSaved(await api<TranslationData>(url, { method: 'PUT', json: { texts, checked } }));
    }, checked ? t('Translation saved. Visitors who choose this language will see it.') : t('Draft saved. It is not shown on the website yet.'));
    if (ok) { setEdits({}); setKept({}); }
  }
  async function remove() {
    const yes = await confirm({
      title: t('Delete this translation?'), subject: nameOf(lang), message: t('The original stays as it is. This cannot be undone.'),
      confirmLabel: t('Delete translation'), danger: true,
    });
    if (yes && (await action.run('delete', async () => onSaved(await api<TranslationData>(url, { method: 'DELETE' })), t('Translation deleted')))) setEdits({});
  }

  return (
    // Enter in a text box must not submit the form around this editor.
    <div className="px-5 py-5 sm:px-6" onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') e.preventDefault(); }}>
      <p className="flex items-start gap-2 text-sm text-slate-600">
        <MIcon name="info" size={16} className="mt-0.5 shrink-0 text-slate-400" />
        <span>
          {t('Leave a text empty to show the original. For Bible verses, copy the wording from your church’s own Bible.')}
          {saved?.checked && !!saved.outdated.length && <strong className="mt-1 block font-semibold text-red-700">{t('The original has changed. Update the marked texts, then save again.')}</strong>}
          {locked && editable && <strong className="mt-1 block font-semibold text-amber-800">{t('This translation is on the website. Only someone with publishing rights can change it.')}</strong>}
        </span>
      </p>

      {!locked && service && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <SubmitButton type="button" className="btn-secondary" pending={!!progress} pendingLabel={progress ? t('Translating {done} of {total}…', progress) : undefined} disabled={!waiting.length || !!action.pending} onClick={() => void suggest(waiting)}>
            <MIcon name="globe" size={15} /> {t('Translate empty texts')}
          </SubmitButton>
          {services.length > 1 ? (
            <Select variant="pill" aria-label={t('Translation service')} value={service.id} disabled={!!progress}
              onChange={(v) => { setChosen(v); try { localStorage.setItem('translate-service', v); } catch { /* private mode */ } }}
              options={services.map((s) => ({ value: s.id, label: s.name }))} />
          ) : <span className="text-xs text-slate-500">{service.name}</span>}
          <p className="min-w-0 basis-full text-xs text-slate-600 sm:flex-1 sm:basis-0">{t('Writes a first draft from the last saved original. Always read it before showing it on the website.')}</p>
        </div>
      )}

      <fieldset disabled={locked || !!action.pending || !!progress} className="mt-5 min-w-0 divide-y divide-slate-100 border-t border-slate-100">
        {data.texts.map(({ path, text }) => {
          const type = fields.find((f) => f.name === path.split('.')[0])?.type;
          const long = text.length > 80 || text.includes('\n') || type === 'textarea' || type === 'longtext';
          const inputId = `tr-${lang}-${path}`;
          const common = { id: inputId, lang, className: 'input', value: value(path), onChange: (e: { target: { value: string } }) => setEdits((p) => ({ ...p, [path]: e.target.value })) };
          return (
            <div key={path} className="grid gap-3 py-4 lg:grid-cols-2 lg:gap-6">
              <div className="min-w-0">
                <p className="label">{labelFor(path)}</p>
                <p lang={data.original} className="max-h-96 overflow-y-auto rounded-lg bg-slate-50 px-3 py-2 text-sm break-words whitespace-pre-wrap text-slate-700">{text}</p>
              </div>
              <div className="min-w-0">
                <label className="label flex items-center gap-2" htmlFor={inputId}>
                  <span lang={lang}>{nameOf(lang)}</span><span className="sr-only">: {labelFor(path)}</span>
                  {saved?.outdated.includes(path) && <Pill tone="red">{t('Original changed')}</Pill>}
                  {!locked && service && !byHand(path) && (
                    <button type="button" className="ml-auto text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50" onClick={(e) => { e.preventDefault(); void suggest([path]); }}>
                      {value(path).trim() ? t('Translate again') : t('Translate')}
                    </button>
                  )}
                </label>
                {long ? <textarea {...common} rows={Math.min(18, Math.max(3, Math.ceil(text.length / 60) + text.split('\n').length))} /> : <input {...common} />}
                {kept[path] && <p className="mt-1.5 flex items-start gap-1.5 text-xs text-amber-800"><MIcon name="alert" size={14} className="mt-px shrink-0" /> {t('Not everything was translated. Lines with a Bible verse, or where the service changed a number or time, need to be translated by you.')}</p>}
                {byHand(path) && <p className="mt-1.5 text-xs text-slate-500">{t('Copy this verse from your church’s own Bible.')}</p>}
              </div>
            </div>
          );
        })}
      </fieldset>

      {!locked && (
        <div className="sticky bottom-0 z-10 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 sm:-mx-6 sm:px-6 lg:rounded-b-2xl">
          <p className="text-xs text-slate-500 tabular-nums">
            {t('{n} of {total} texts translated', { n: done, total: data.texts.length })}
            {dirty && <span className="ml-2 font-semibold text-amber-700">{t('Unsaved changes')}</span>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {saved && (
              <button type="button" className="btn text-red-700 hover:bg-red-50" disabled={!!action.pending} onClick={() => void remove()}>
                {action.pending === 'delete' ? <Spinner /> : <MIcon name="trash" size={15} />} {t('Delete translation')}
              </button>
            )}
            <SubmitButton type="button" className="btn-secondary" pending={action.pending === 'draft'} disabled={!!action.pending || !!progress || !done} onClick={() => void save(false)}>
              {saved?.checked ? t('Hide and save as draft') : t('Save as draft')}
            </SubmitButton>
            {mayShow && (
              <SubmitButton type="button" className="btn-primary" pending={action.pending === 'checked'} disabled={!!action.pending || !!progress || !done} onClick={() => void save(true)}>
                <MIcon name="check" size={15} /> {t('I’ve checked it, show it')}
              </SubmitButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
