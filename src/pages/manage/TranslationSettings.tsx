import { useState } from 'react';
import { ErrorState } from '../../components/ui';
import { FormAlert, Spinner, SubmitButton, useAction, useSubmit, useToast } from '../../components/feedback';
import { api, useApi } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { Pill } from './cells';
import { useConfirm } from './confirm';
import { Panel } from './kit';
import { MIcon } from './ManageLayout';

type ServiceId = 'addis' | 'google' | 'other';
interface Service {
  id: ServiceId; name: string; customName: string; url: string; model: string;
  /** Last characters of the saved key; null when none is saved here. */
  keyHint: string | null;
  /** The key comes from the server's environment. */
  fromServer: boolean;
}
interface ServiceSettings { provider: ServiceId; services: Service[] }

const ABOUT: Record<ServiceId, string> = {
  addis: 'Ethiopian service made for Amharic and Afaan Oromoo.',
  google: 'Needs a Google Cloud account with the Cloud Translation API turned on.',
  other: 'OpenAI, Gemini, OpenRouter and others that work the same way.',
};
const URL = '/manage/translation-services';

/** The service behind the Translate button. Keys are only ever sent to the server, never back. */
export function TranslationSettings() {
  const { data, error, reload, setData } = useApi<ServiceSettings>(URL);
  if (error && !data) return <div className="p-5 sm:p-6"><ErrorState error={error} onRetry={reload} /></div>;
  if (!data) return <div className="flex justify-center p-12"><Spinner className="h-5 w-5 text-brand-700" /></div>;
  return <ServiceForm data={data} onSaved={setData} />;
}

function ServiceForm({ data, onSaved }: { data: ServiceSettings; onSaved: (d: ServiceSettings) => void }) {
  const { t } = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const [id, setId] = useState<ServiceId>(data.provider);
  const service = data.services.find((s) => s.id === id)!;
  const [key, setKey] = useState('');
  const [other, setOther] = useState(() => { const o = data.services.find((s) => s.id === 'other')!; return { name: o.customName, url: o.url, model: o.model }; });
  const { run, pending, error, setError, fieldErrors } = useSubmit();
  const action = useAction();
  const [sample, setSample] = useState<{ text: string; am: string; om: string } | null>(null);
  const busy = pending || !!action.pending;
  const ready = !!key.trim() || service.keyHint !== null || service.fromServer;
  const body = () => ({ provider: id, ...(key.trim() ? { key: key.trim() } : {}), ...(id === 'other' ? other : {}) });

  async function save() {
    if (await run(async () => onSaved(await api<ServiceSettings>(URL, { method: 'PUT', json: body() })))) {
      setKey('');
      toast.success(t('Translation service saved'));
    }
  }
  async function test() {
    setSample(null);
    await run(async () => setSample(await api(`${URL}/test`, { method: 'POST', json: body() })));
  }
  async function removeKey() {
    const yes = await confirm({ title: t('Remove this key?'), subject: `${service.customName || t(service.name)} · ····${service.keyHint}`, message: t('This service can’t be used until a new key is entered.'), confirmLabel: t('Remove key'), danger: true });
    if (yes) await action.run('remove', async () => onSaved(await api<ServiceSettings>(`${URL}/${id}/key`, { method: 'DELETE' })), t('Key removed'));
  }
  const field = (name: 'name' | 'url' | 'model', label: string, placeholder: string, help?: string) => (
    <div>
      <label className="label" htmlFor={`ts-${name}`}>{t(label)}</label>
      <input id={`ts-${name}`} className="input" value={other[name]} placeholder={placeholder} aria-invalid={!!fieldErrors[name]}
        onChange={(e) => { setOther((p) => ({ ...p, [name]: e.target.value })); setSample(null); }} />
      {fieldErrors[name] ? <p className="mt-1 text-sm text-red-700">{t(fieldErrors[name])}</p> : help && <p className="mt-1 text-xs text-slate-500">{t(help)}</p>}
    </div>
  );

  return (
    <form className="flex min-w-0 flex-col" onSubmit={(e) => { e.preventDefault(); void save(); }} aria-busy={busy}>
      <Panel title={t('Translation service')} description={t('Writes the first drafts when staff press Translate. Only text for the public website is sent to it.')}>
        <fieldset disabled={busy} className="min-w-0 space-y-6">
          <div role="radiogroup" aria-label={t('Translation service')} className="grid gap-2 lg:grid-cols-3">
            {data.services.map((s) => (
              <label key={s.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${id === s.id ? 'border-brand-700/40 bg-brand-50/50 ring-1 ring-brand-700/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input type="radio" name="service" className="mt-1 shrink-0" checked={id === s.id} onChange={() => { setId(s.id); setKey(''); setSample(null); setError(null); }} />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-900">
                    {s.customName || t(s.name)}
                    {data.provider === s.id && (s.keyHint !== null || s.fromServer) ? <Pill tone="green">{t('In use')}</Pill> : s.keyHint !== null || s.fromServer ? <Pill>{t('Key saved')}</Pill> : null}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">{t(ABOUT[s.id])}</span>
                </span>
              </label>
            ))}
          </div>

          {id === 'other' && (
            <div className="grid gap-4 sm:grid-cols-2">
              {field('url', 'Web address of the API', 'https://api.openai.com/v1', 'From the service’s documentation, where it says “OpenAI compatible”.')}
              {field('model', 'Model', 'gpt-…', 'The exact name from the service’s list of models.')}
              {field('name', 'Name shown to staff', 'Gemini')}
            </div>
          )}

          <div>
            <label className="label" htmlFor="ts-key">{t('API key')}</label>
            <input id="ts-key" type="password" autoComplete="new-password" spellCheck={false} className="input max-w-xl font-mono" value={key} aria-invalid={!!fieldErrors.key}
              placeholder={service.keyHint !== null ? t('Saved, ends in {end}. Type here to replace it.', { end: service.keyHint }) : service.fromServer ? t('Using the key set on the server') : t('Paste the key here')}
              onChange={(e) => { setKey(e.target.value); setSample(null); }} />
            {fieldErrors.key && <p className="mt-1 text-sm text-red-700">{t(fieldErrors.key)}</p>}
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-slate-500">
              {t('Stored encrypted. After saving, only the last 4 characters are ever shown.')}
              {service.keyHint !== null && <button type="button" className="font-semibold text-red-700 hover:underline" onClick={() => void removeKey()}>{t('Remove key')}</button>}
            </p>
          </div>
        </fieldset>

        <div className="mt-6 space-y-3 empty:hidden">
          <FormAlert error={Object.keys(fieldErrors).length ? t('Please correct the highlighted fields below.') : error} onDismiss={() => setError(null)} />
          {sample && (
            <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <p className="flex items-center gap-2 font-semibold"><MIcon name="check" size={15} /> {t('The service answered')}</p>
              <dl className="mt-2 space-y-1.5">
                {([['English', 'en', sample.text], ['አማርኛ', 'am', sample.am], ['Afaan Oromoo', 'om', sample.om]] as const).map(([label, lang, text]) => (
                  <div key={lang} className="grid gap-x-3 sm:grid-cols-[8rem_minmax(0,1fr)]"><dt className="text-emerald-800">{label}</dt><dd lang={lang} className="break-words">{text}</dd></div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </Panel>
      <div className="sticky bottom-0 z-10 mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3 sm:px-6 lg:rounded-br-2xl">
        <p className="text-xs text-slate-500">{t('Only super administrators can see this section.')}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" disabled={busy || !ready} onClick={() => void test()}>{pending ? <Spinner /> : <MIcon name="globe" size={15} />} {t('Test it')}</button>
          <SubmitButton disabled={busy || !ready}>{t('Save and use')}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
