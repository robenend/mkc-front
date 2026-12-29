import { fill } from './ui';
import { FormEvent, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api, ApiError } from '../lib/api';
import { Select } from './Select';
import { FormAlert, SubmitButton, translateMessage } from './feedback';
import { useT } from '../lib/i18n';

type Kind = 'CONTACT' | 'VOLUNTEER' | 'PRAYER';

/** Optional topics for prayer requests, sent as the subject so staff can see them at a glance. */
const PRAYER_TOPICS = ['Healing', 'Family', 'Guidance', 'Work and provision', 'Salvation', 'Grief', 'Thanksgiving', 'Other'];

const COPY: Record<Kind, { submit: string; done: string; message: string; placeholder: string }> = {
  CONTACT: { submit: 'Send message', done: 'Thank you. Your message has been sent and someone will reply soon.', message: 'Message', placeholder: 'Write your message here…' },
  VOLUNTEER: { submit: 'Offer to volunteer', done: 'Thank you for offering to serve. We will be in touch.', message: 'How would you like to help?', placeholder: 'e.g. worship team, children’s ministry, hospitality, media…' },
  PRAYER: { submit: 'Send prayer request', done: 'Thank you. Your request has been received and will be prayed for.', message: 'Prayer request', placeholder: 'Share what you would like us to pray for…' },
};

/** Contact, volunteer and prayer forms. Includes a honeypot field and consent checkbox. */
export function SubmissionForm({ type, branchId, branches }: { type: Kind; branchId?: string; branches?: { id: string; name: string }[] }) {
  const { t: tr } = useT();
  const opened = useRef(Date.now());
  const sending = useRef(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState<ApiError | null>(null);
  const copy = COPY[type];
  const prayer = type === 'PRAYER';
  const id = (f: string) => `${type.toLowerCase()}-${f}`;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Ignore repeat clicks while a request is already on its way.
    if (sending.current) return;
    sending.current = true;
    const form = new FormData(e.currentTarget);
    setState('sending');
    setError(null);
    try {
      await api('/public/submissions', {
        method: 'POST',
        json: {
          type,
          name: form.get('name'),
          email: form.get('email'),
          phone: form.get('phone'),
          subject: (form.get('subject') as string) || undefined,
          message: form.get('message'),
          branchId: (form.get('branchId') as string) || branchId || undefined,
          confidential: form.get('confidential') === 'on',
          consent: form.get('consent') === 'on',
          website: form.get('website'),
          elapsedMs: Date.now() - opened.current,
        },
      });
      setState('done');
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError('Could not send. Please try again.', 0));
      setState('idle');
    } finally {
      sending.current = false;
    }
  }

  if (state === 'done') {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
        </span>
        <div>
          <p className="font-medium">{tr(copy.done)}</p>
          <button type="button" className="link mt-2 text-sm" onClick={() => { opened.current = Date.now(); setState('idle'); }}>{tr('Send another')}</button>
        </div>
      </div>
    );
  }

  const fieldError = (path: string) => error?.issues.find((i) => i.path === path)?.message;

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={state === 'sending'}>
     <fieldset disabled={state === 'sending'} className="space-y-4">
      <FormAlert error={error ? (error.issues.length ? tr('Please check the highlighted fields below.') : error.message) : null} onDismiss={() => setError(null)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={id('name')}>
            {tr('Name')} {prayer && <span className="font-normal text-stone-500">{tr('(optional)')}</span>}
          </label>
          <input className="input" id={id('name')} name="name" autoComplete="name" placeholder={tr('Your full name')} required={!prayer} maxLength={120} />
        </div>
        <div>
          <label className="label" htmlFor={id('email')}>
            {tr('Email')} {prayer && <span className="font-normal text-stone-500">{tr('(optional)')}</span>}
          </label>
          <input className="input" id={id('email')} name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={200} aria-invalid={!!fieldError('email')} />
          {fieldError('email') && <p className="mt-1 text-sm text-red-700">{translateMessage(fieldError('email')!, tr)}</p>}
        </div>
        <div>
          <label className="label" htmlFor={id('phone')}>
            {tr('Phone')} <span className="font-normal text-stone-500">{tr('(optional)')}</span>
          </label>
          <input className="input" id={id('phone')} name="phone" type="tel" autoComplete="tel" placeholder="+251 9XX XXX XXX" maxLength={50} />
        </div>
        {branches && branches.length > 0 && !branchId && (
          <div>
            <label className="label" htmlFor={id('branch')}>
              {tr('Branch')} <span className="font-normal text-stone-500">{tr('(optional)')}</span>
            </label>
            <Select id={id('branch')} name="branchId" defaultValue=""
              options={[{ value: '', label: tr('Main office') }, ...branches.map((b) => ({ value: b.id, label: b.name }))]} />
          </div>
        )}
      </div>
      {type === 'CONTACT' && (
        <div>
          <label className="label" htmlFor={id('subject')}>
            {tr('Subject')}
          </label>
          <input className="input" id={id('subject')} name="subject" maxLength={200} placeholder={tr('What is this about?')} />
        </div>
      )}
      {prayer && (
        <fieldset>
          <legend className="label">{tr('What is it about?')} <span className="font-normal text-stone-500">{tr('(optional)')}</span></legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {PRAYER_TOPICS.map((t) => (
              <label key={t} className="cursor-pointer">
                <input type="radio" name="subject" value={t} className="peer sr-only" />
                <span className="inline-flex rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm text-slate-700 transition peer-checked:border-ink-950 peer-checked:bg-ink-950 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-2 hover:border-slate-400">{tr(t)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label className="label" htmlFor={id('message')}>
          {tr(copy.message)}
        </label>
        <textarea className="input min-h-32" id={id('message')} name="message" placeholder={tr(copy.placeholder)} required minLength={5} maxLength={5000} aria-invalid={!!fieldError('message')} />
        {fieldError('message') && <p className="mt-1 text-sm text-red-700">{translateMessage(fieldError('message')!, tr)}</p>}
      </div>
      {/* Honeypot: hidden from people and screen readers. */}
      <div className="hidden" aria-hidden>
        <label htmlFor={id('website')}>{tr('Website')}</label>
        <input id={id('website')} name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {prayer && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="confidential" className="mt-1" />
          <span>{tr('Keep this confidential — only senior pastoral staff will see it.')}</span>
        </label>
      )}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>
          {fill(tr('I agree that the church may store this information to respond to me, as described in the {policy}.'), { policy: <Link to="/privacy" className="link">{tr('privacy policy')}</Link> })}
        </span>
      </label>
      {fieldError('consent') && <p className="text-sm text-red-700">{translateMessage(fieldError('consent')!, tr)}</p>}
      <SubmitButton pending={state === 'sending'} pendingLabel={tr('Sending…')}>{tr(copy.submit)}</SubmitButton>
     </fieldset>
    </form>
  );
}
