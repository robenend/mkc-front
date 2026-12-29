import { FormEvent, ReactElement, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Seo } from '../../components/Seo';
import { ArrowIcon, PageHero, Reveal } from '../../components/modern';
import { FormAlert, SubmitButton, translateMessage } from '../../components/feedback';
import { Empty, fill } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { APP_SECTIONS, APP_TYPES, AppType, QField } from '../../lib/applications';
import { useT } from '../../lib/i18n';

const SLUGS: Record<string, AppType> = { membership: 'MEMBERSHIP', baptism: 'BAPTISM', transfer: 'TRANSFER' };
const SLUG_OF: Record<AppType, string> = { MEMBERSHIP: 'membership', BAPTISM: 'baptism', TRANSFER: 'transfer' };

function TypeIcon({ type, className = 'h-6 w-6' }: { type: AppType; className?: string }) {
  const paths: Record<AppType, ReactElement> = {
    MEMBERSHIP: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
    BAPTISM: <path d="M12 2.7c3.3 3.9 6 7.6 6 11.3a6 6 0 0 1-12 0c0-3.7 2.7-7.4 6-11.3Z" />,
    TRANSFER: <><path d="M17 3l4 4-4 4" /><path d="M3 7h18" /><path d="M7 21l-4-4 4-4" /><path d="M21 17H3" /></>,
  };
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[type]}</svg>;
}

/** /join: the three ways to take a step with the church. */
export function JoinPage() {
  const { t: tr } = useT();
  return (
    <>
      <Seo title={tr('Join the church')} description={tr('Become a member, register for baptism, or transfer your membership from another church.')} />
      <PageHero
        overlap
        crumbs={[{ to: '/', label: tr('Home') }, { label: tr('Join') }]}
        title={tr('Take your next step')}
        subtitle={tr('Whether you are ready to be baptised, to become a member, or are moving from another church, start here. A pastor will walk with you through each step.')}
      />
      <div className="container-page relative z-10 -mt-20 grid gap-5 pb-16 sm:-mt-24 sm:pb-24 md:grid-cols-3">
        {(Object.keys(APP_TYPES) as AppType[]).map((t) => {
          const info = APP_TYPES[t];
          return (
            <Reveal key={t} className="is-in">
              <Link to={`/join/${SLUG_OF[t]}`} className="group flex h-full flex-col rounded-[2rem] bg-white p-7 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-ink-900/15 sm:p-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-950 text-gold-400"><TypeIcon type={t} /></span>
                <h2 className="mt-6 font-display text-2xl font-semibold tracking-tight text-ink-950">{tr(info.title)}</h2>
                <p className="mt-2 flex-1 leading-relaxed text-slate-600">{tr(info.intro)}</p>
                <ol className="mt-6 space-y-2 border-t border-slate-100 pt-5 text-sm text-slate-600">
                  {info.next.map((n, i) => (
                    <li key={i} className="flex gap-2.5"><span className="font-display font-semibold text-brand-700">{i + 1}.</span>{tr(n)}</li>
                  ))}
                </ol>
                <span className="mt-6 inline-flex items-center gap-2 font-display text-sm font-semibold text-brand-700">{tr('Fill in the form')} <ArrowIcon className="h-4 w-4 transition group-hover:translate-x-1" /></span>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </>
  );
}

function Question({ f, value, onChange, error }: { f: QField; value: any; onChange: (v: any) => void; error?: string }) {
  const { t: tr } = useT();
  const id = `q-${f.name}`;
  const label = (
    <span className="label">
      {tr(f.label)}
      {!f.required && f.type !== 'check' && <span className="font-normal text-slate-400"> {tr('(optional)')}</span>}
    </span>
  );
  const help = (f.help || error) && <p className={`mt-1 text-sm ${error ? 'text-red-700' : 'text-slate-500'}`}>{error ? translateMessage(error, tr) : f.help && tr(f.help)}</p>;
  if (f.type === 'radio') {
    return (
      <fieldset className={f.half ? '' : 'sm:col-span-2'}>
        <legend>{label}</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {f.options!.map((o) => (
            <label key={o.value} className="cursor-pointer">
              <input type="radio" name={f.name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="peer sr-only" required={f.required} />
              <span className="inline-flex rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition peer-checked:border-ink-950 peer-checked:bg-ink-950 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600 peer-focus-visible:ring-offset-2 hover:border-slate-400">{tr(o.label)}</span>
            </label>
          ))}
        </div>
        {help}
      </fieldset>
    );
  }
  return (
    <div className={f.half ? '' : 'sm:col-span-2'}>
      <label htmlFor={id}>{label}</label>
      {f.type === 'textarea' ? (
        <textarea id={id} className="input min-h-28" value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={f.required} maxLength={4000} placeholder={f.placeholder && tr(f.placeholder)} aria-invalid={!!error} />
      ) : f.type === 'select' ? (
        <select id={id} className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} required={f.required} aria-invalid={!!error}>
          <option value="">{tr('Choose…')}</option>
          {f.options!.map((o) => <option key={o.value} value={o.value}>{tr(o.label)}</option>)}
        </select>
      ) : (
        <input id={id} className="input" type={f.type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={f.required} placeholder={f.placeholder && tr(f.placeholder)} aria-invalid={!!error}
          autoComplete={f.name === 'fullName' ? 'name' : f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : undefined} maxLength={300} />
      )}
      {help}
    </div>
  );
}

/** /join/:type: one of the three forms. */
export function ApplyPage() {
  const { t: tr } = useT();
  const { type: slug } = useParams();
  const type = slug ? SLUGS[slug] : undefined;
  const opened = useRef(Date.now());
  const [values, setValues] = useState<Record<string, any>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  if (!type) return <div className="container-page py-24"><Empty>{tr('That form does not exist.')} <Link className="link" to="/join">{tr('See all forms')}</Link></Empty></div>;
  const info = APP_TYPES[type];
  const set = (k: string, v: any) => setValues((s) => ({ ...s, [k]: v }));
  const wantsUpload = type === 'TRANSFER' && values.letter === 'UPLOAD';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setErrors({});
    setError(null);
    const form = new FormData();
    const website = (e.currentTarget.elements.namedItem('website') as HTMLInputElement | null)?.value;
    form.append('data', JSON.stringify({ ...values, type, website, elapsedMs: Date.now() - opened.current }));
    if (wantsUpload) for (const f of files) form.append('documents', f);
    try {
      await api('/public/applications', { method: 'POST', body: form });
      setDone(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError && err.issues.length) {
        setErrors(Object.fromEntries(err.issues.map((i) => [i.path.split('.')[0], i.message])));
        setError('Please check the highlighted answers.');
      } else setError(err instanceof Error ? err.message : tr('Could not send the form. Please try again.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Seo title={tr(info.title)} description={tr(info.intro)} />
      <PageHero overlap crumbs={[{ to: '/', label: tr('Home') }, { to: '/join', label: tr('Join') }, { label: tr(info.short) }]} title={tr(info.title)} subtitle={tr(info.intro)} />
      <div className="container-page relative z-10 -mt-20 grid gap-6 pb-16 sm:-mt-24 sm:pb-24 lg:grid-cols-12 lg:gap-8">
        <Reveal className="is-in rounded-[2rem] bg-white p-6 shadow-2xl shadow-ink-900/10 ring-1 ring-slate-200/70 sm:p-10 lg:col-span-8 lg:self-start">
          {done ? (
            <div className="py-8 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
                <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5L20 7" /></svg>
              </span>
              <h2 className="mt-5 font-display text-2xl font-semibold text-ink-950">{tr('Thank you, {name}!', { name: String(values.fullName ?? '').split(' ')[0] })}</h2>
              <p className="mx-auto mt-2 max-w-md text-slate-600">{fill(tr('We have received your form. A pastor or the church office will contact you on {phone} soon.'), { phone: <b>{values.phone}</b> })}</p>
              <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-full bg-ink-950 px-6 py-3 font-display text-sm font-semibold text-white hover:bg-brand-700">{tr('Back to the home page')}</Link>
            </div>
          ) : (
            <form onSubmit={submit} noValidate={false}>
              <fieldset disabled={pending} className="space-y-10">
                <FormAlert error={error} onDismiss={() => setError(null)} />
                {APP_SECTIONS[type].map((section, si) => (
                  <section key={section.title}>
                    <div className="mb-5 flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950 font-display text-sm font-semibold text-gold-400">{si + 1}</span>
                      <h2 className="font-display text-xl font-semibold tracking-tight text-ink-950">{tr(section.title)}</h2>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      {section.fields.filter((f) => !f.when || f.when(values)).map((f) => (
                        <Question key={f.name} f={f} value={values[f.name]} onChange={(v) => set(f.name, v)} error={errors[f.name]} />
                      ))}
                      {type === 'TRANSFER' && section.title === 'Your previous church' && wantsUpload && (
                        <div className="sm:col-span-2">
                          <label className="label" htmlFor="q-documents">{tr('Attach the letter')}</label>
                          <input id="q-documents" type="file" accept="application/pdf,image/jpeg,image/png" multiple className="input file:mr-3 file:rounded-full file:border-0 file:bg-ink-950 file:px-4 file:py-1.5 file:text-sm file:font-semibold file:text-white"
                            onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 3))} aria-invalid={!!errors.documents} />
                          <p className={`mt-1 text-sm ${errors.documents ? 'text-red-700' : 'text-slate-500'}`}>{errors.documents ? translateMessage(errors.documents, tr) : tr('PDF or a clear photo (JPG, PNG). Up to 3 files, 8 MB each. Only church staff can open it.')}</p>
                        </div>
                      )}
                    </div>
                  </section>
                ))}

                <div className="hidden" aria-hidden><label htmlFor="q-website">{tr('Website')}</label><input id="q-website" name="website" tabIndex={-1} autoComplete="off" /></div>

                <div className="space-y-3 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/70">
                  {type === 'MEMBERSHIP' && (
                    <label className="flex items-start gap-3 text-sm">
                      <input type="checkbox" className="mt-1" checked={!!values.agreeStatement} onChange={(e) => set('agreeStatement', e.target.checked || undefined)} required />
                      <span>{fill(tr('I believe in the church’s {statement} and want to commit to the church family.'), { statement: <Link to="/about#beliefs" className="link">{tr('statement of faith')}</Link> })}</span>
                    </label>
                  )}
                  {type === 'BAPTISM' && (
                    <label className="flex items-start gap-3 text-sm">
                      <input type="checkbox" className="mt-1" checked={!!values.attendClass} onChange={(e) => set('attendClass', e.target.checked || undefined)} required />
                      <span>{tr('I will attend the baptism class before being baptised.')}</span>
                    </label>
                  )}
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" className="mt-1" checked={!!values.consent} onChange={(e) => set('consent', e.target.checked || undefined)} required />
                    <span>{fill(tr('I agree that the church may keep these details to process my form and contact me, as described in the {policy}.'), { policy: <Link to="/privacy" className="link">{tr('privacy policy')}</Link> })}</span>
                  </label>
                  {(errors.consent || errors.agreeStatement || errors.attendClass) && <p className="text-sm text-red-700">{translateMessage((errors.consent ?? errors.agreeStatement ?? errors.attendClass)!, tr)}</p>}
                </div>
                <SubmitButton pending={pending} pendingLabel={tr('Sending…')} className="btn-primary w-full py-3.5 sm:w-auto sm:px-10">{tr('Send my form')}</SubmitButton>
              </fieldset>
            </form>
          )}
        </Reveal>

        <div className="space-y-5 lg:col-span-4">
          <Reveal className="is-in rounded-[2rem] border border-slate-200 bg-white p-7 sm:p-8">
            <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('What happens next')}</p>
            <ol className="mt-6 space-y-6">
              {info.next.map((step, i) => (
                <li key={i} className="relative flex gap-4">
                  {i < info.next.length - 1 && <span className="absolute top-10 bottom-[-1.25rem] left-[1.1rem] w-px bg-slate-200" aria-hidden />}
                  <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-950 font-display text-sm font-semibold text-gold-400">{i + 1}</span>
                  <p className="pt-1.5 text-sm leading-relaxed text-slate-600">{tr(step)}</p>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal className="is-in rounded-[2rem] bg-slate-50 p-7 ring-1 ring-slate-200/70 sm:p-8">
            <p className="font-display text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">{tr('Other forms')}</p>
            <ul className="mt-4 space-y-2">
              {(Object.keys(APP_TYPES) as AppType[]).filter((t) => t !== type).map((t) => (
                <li key={t}>
                  <Link to={`/join/${SLUG_OF[t]}`} className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200/70 transition hover:ring-slate-300">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-950 text-gold-400"><TypeIcon type={t} className="h-4 w-4" /></span>
                    <span className="font-display text-sm font-semibold text-ink-950">{tr(APP_TYPES[t].title)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </>
  );
}
