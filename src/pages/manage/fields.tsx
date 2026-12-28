import { ReactNode, useState } from 'react';
import { api, useApi } from '../../lib/api';
import { FormAlert, SubmitButton, useSubmit, useToast } from '../../components/feedback';
import { MIcon } from './ManageLayout';
import { fromLocalInput, toLocalInput } from '../../lib/format';
import { SOCIAL_PLATFORMS } from '../../lib/site';
import { SOCIAL_LABELS, SocialIcon } from '../../components/SocialIcon';
import { MediaPicker } from './MediaPicker';
import { Select } from '../../components/Select';
import { VideoPlayer } from '../../components/VideoPlayer';
import { parseVideo } from '../../lib/video';
import { TFn, translate, useT } from '../../lib/i18n';
import { translateMessage } from '../../components/feedback';

export type FieldType =
  | 'text' | 'textarea' | 'longtext' | 'number' | 'checkbox' | 'email' | 'url' | 'date' | 'datetime'
  | 'select' | 'relation' | 'relations' | 'media' | 'schedule' | 'gallery' | 'social' | 'stringlist' | 'links'
  | 'linkcolumns' | 'socialprofiles' | 'stats' | 'speaker' | 'focusareas' | 'video';

/**
 * A form field. `label`, `help`, `placeholder`, `section` and option labels are written in English and
 * translated when the field is shown, so definitions anywhere in the app need no t() calls.
 */
export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: { value: string; label: string }[];
  /** For relation(s): management API path that lists options. */
  source?: string;
  /** For media: restrict to a MIME prefix. */
  accept?: 'image' | 'audio' | 'video' | 'application';
  /** Show the field only when this returns true. */
  when?: (values: Record<string, any>) => boolean;
  /** Group heading. */
  section?: string;
  readOnly?: boolean;
  placeholder?: string;
  /** Layout in the two-column form grid. Defaults: short inputs take half the row, everything else the full row. */
  width?: 'half' | 'full';
}

const HALF_TYPES: FieldType[] = ['text', 'number', 'email', 'url', 'date', 'datetime', 'select', 'relation'];
const isHalf = (f: Field) => (f.width ? f.width === 'half' : HALF_TYPES.includes(f.type));

/**
 * Width of each field on a six-column grid, so rows are always full and no gaps are left: short fields in a
 * row share it, and when they don't divide evenly the first ones are wider. Switches are lined up with
 * switches only. Two to a row; with `wide`, three on very large screens.
 */
function fieldSpans(fields: Field[], wide: boolean): string[] {
  const kind = (f: Field) => (f.type === 'checkbox' ? 'switch' : isHalf(f) ? 'short' : 'full');
  const out: string[] = [];
  for (let i = 0; i < fields.length;) {
    const k = kind(fields[i]);
    let n = 1;
    if (k !== 'full') while (i + n < fields.length && kind(fields[i + n]) === k) n++;
    // How many leading fields sit two to a row before the rest go three to a row.
    const pairs = n % 3 === 1 ? 4 : n % 3 === 2 ? 2 : 0;
    for (let j = 0; j < n; j++) {
      const two = k === 'full' || (n % 2 === 1 && j === 0) ? 'sm:col-span-6' : 'sm:col-span-3';
      const three = k === 'full' || n === 1 ? '2xl:col-span-6' : j < pairs ? '2xl:col-span-3' : '2xl:col-span-2';
      out.push(wide ? `${two} ${three}` : two);
    }
    i += n;
  }
  return out;
}

/** The field with its English texts translated into the interface language. */
function translateField(field: Field, t: TFn): Field {
  return {
    ...field,
    label: t(field.label),
    help: field.help && t(field.help),
    placeholder: field.placeholder && t(field.placeholder),
    section: field.section && t(field.section),
    options: field.options?.map((o) => ({ ...o, label: t(o.label) })),
  };
}

function Label({ field, htmlFor }: { field: Field; htmlFor: string }) {
  return (
    <label className="label" htmlFor={htmlFor}>
      {field.label}
      {field.required && <span className="text-red-700" aria-hidden> *</span>}
    </label>
  );
}

function Help({ text, error, id }: { text?: string; error?: string; id: string }) {
  const { t } = useT();
  return (
    <>
      {text && <p id={`${id}-help`} className="mt-1 text-xs text-slate-500">{text}</p>}
      {error && <FieldError id={`${id}-error`} error={error} t={t} />}
    </>
  );
}

/** Validation message under a field; messages from the server are translated when a translation exists. */
function FieldError({ error, id, t }: { error?: string; id?: string; t?: TFn }) {
  if (!error) return null;
  return <p id={id} className="mt-1 text-sm text-red-700">{translateMessage(error, t ?? translate)}</p>;
}

function RelationOptions({ source, children }: { source: string; children: (opts: { id: string; label: string }[]) => ReactNode }) {
  const { data } = useApi<{ items: { id: string; name?: string; title?: string }[] }>(`${source}${source.includes('?') ? '&' : '?'}pageSize=200`);
  return <>{children((data?.items ?? []).map((i) => ({ id: i.id, label: i.name ?? i.title ?? i.id })))}</>;
}

export function FieldInput({ field: source, value, onChange, error }: { field: Field; value: any; onChange: (v: any) => void; error?: string }) {
  const { t } = useT();
  const field = translateField(source, t);
  const id = `f-${field.name}`;
  const describedBy = [field.help ? `${id}-help` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  const placeholder =
    field.placeholder ??
    ({ email: 'name@example.org', url: 'https://', number: '0', text: field.label, textarea: `${field.label}…`, longtext: `${field.label}…` } as Partial<Record<FieldType, string>>)[field.type];
  const common = { id, placeholder, 'aria-describedby': describedBy, 'aria-invalid': !!error || undefined, required: field.required, disabled: field.readOnly };

  switch (field.type) {
    case 'checkbox':
      return (
        <div className="flex h-full flex-col [&>label]:flex-1">
          <Toggle id={id} checked={!!value} onChange={onChange} label={field.label} description={field.help} disabled={field.readOnly} />
          <FieldError id={`${id}-error`} error={error} t={t} />
        </div>
      );
    case 'textarea':
    case 'longtext':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <textarea {...common} className={`input [field-sizing:content] max-h-[36rem] leading-relaxed ${field.type === 'longtext' ? 'min-h-36' : 'min-h-24'}`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1"><Help text={field.help} error={error} id={id} /></div>
            {field.type === 'longtext' && value && <p className="mt-1 shrink-0 text-xs text-slate-400 tabular-nums">{t('{n} words', { n: String(value).trim().split(/\s+/).filter(Boolean).length })}</p>}
          </div>
        </div>
      );
    case 'select':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <Select id={id} aria-describedby={describedBy} disabled={field.readOnly} value={value ?? ''} onChange={onChange}
            options={[...(field.required ? [] : [{ value: '', label: field.placeholder || '—' }]), ...(field.options ?? [])]} />
          <Help text={field.help} error={error} id={id} />
        </div>
      );
    case 'relation':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <RelationOptions source={field.source!}>
            {(opts) => (
              <Select id={id} aria-describedby={describedBy} disabled={field.readOnly} value={value ?? ''} onChange={(v) => onChange(v || null)}
                options={[{ value: '', label: source.help?.startsWith('Leave empty') ? t('— Church-wide —') : '—' }, ...opts.map((o) => ({ value: o.id, label: o.label }))]} />
            )}
          </RelationOptions>
          <Help text={field.help} error={error} id={id} />
        </div>
      );
    case 'relations':
      return (
        <fieldset>
          <legend className="label">{field.label}</legend>
          <RelationOptions source={field.source!}>
            {(opts) => (
              <div className="grid max-h-48 gap-1 overflow-y-auto rounded-md border border-slate-200 p-3 sm:grid-cols-2">
                {opts.length === 0 && <p className="text-sm text-slate-500">{t('None available')}</p>}
                {opts.map((o) => {
                  const list: string[] = value ?? [];
                  return (
                    <label key={o.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={list.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...list, o.id] : list.filter((x) => x !== o.id))} />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            )}
          </RelationOptions>
          <Help text={field.help} error={error} id={id} />
        </fieldset>
      );
    case 'datetime':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <input {...common} type="datetime-local" className="input" value={toLocalInput(value)} onChange={(e) => onChange(fromLocalInput(e.target.value))} />
          <Help text={field.help} error={error} id={id} />
        </div>
      );
    case 'date':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <input {...common} type="date" className="input" value={value ? String(value).slice(0, 10) : ''} onChange={(e) => onChange(e.target.value ? new Date(e.target.value + 'T12:00:00').toISOString() : null)} />
          <Help text={field.help} error={error} id={id} />
        </div>
      );
    case 'media':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <MediaField id={id} accept={field.accept} value={value ?? ''} onChange={onChange} disabled={field.readOnly} describedBy={describedBy} />
          <Help text={field.help} error={error} id={id} />
        </div>
      );
    case 'video': {
      const v = parseVideo(value);
      const text = String(value ?? '').trim();
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <input {...common} type="url" inputMode="url" className="input" placeholder="https://www.youtube.com/watch?v=…" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
          <Help text={field.help} error={error} id={id} />
          {text && (
            <div className="mt-3">
              <p className={`flex items-center gap-2 text-sm font-medium ${v ? 'text-emerald-700' : 'text-amber-700'}`}>
                <span className={`h-2 w-2 rounded-full ${v ? 'bg-emerald-500' : 'bg-amber-500'}`} aria-hidden />
                {v ? t('{provider} video. It will play on the sermon page.', { provider: v.label }) : t('This link cannot be played on the site. Visitors will get a button to open it instead.')}
              </p>
              {v && <div className="mt-3 max-w-md overflow-hidden rounded-lg ring-1 ring-slate-200"><VideoPlayer url={text} title={t('Preview')} /></div>}
            </div>
          )}
        </div>
      );
    }
    case 'speaker':
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <SpeakerField id={id} value={value ?? null} onChange={onChange} />
          <Help text={field.help} error={error} id={id} />
        </div>
      );
    case 'schedule':
      return <ScheduleEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'gallery':
      return <GalleryEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'stringlist':
      return <StringListEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'links':
      return <LinksEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'linkcolumns':
      return <LinkColumnsEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'focusareas':
      return <FocusAreasEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'stats':
      return <StatsEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'socialprofiles':
      return <SocialProfilesEditor field={field} value={value ?? []} onChange={onChange} error={error} />;
    case 'social':
      return (
        <fieldset>
          <legend className="label">{field.label}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {['facebook', 'youtube', 'telegram', 'instagram', 'x', 'tiktok'].map((k) => (
              <label key={k} className="text-sm font-medium text-slate-700">
                {SOCIAL_LABELS[k as keyof typeof SOCIAL_LABELS] ?? k}
                <input type="url" className="input mt-1" value={value?.[k] ?? ''} placeholder="https://"
                  onChange={(e) => onChange({ ...(value ?? {}), [k]: e.target.value })} />
              </label>
            ))}
          </div>
          <Help text={field.help} error={error} id={id} />
        </fieldset>
      );
    default:
      return (
        <div>
          <Label field={field} htmlFor={id} />
          <input {...common} className="input"
            type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
            step={field.type === 'number' ? 'any' : undefined}
            value={value ?? ''}
            onChange={(e) => onChange(field.type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value)} />
          <Help text={field.help} error={error} id={id} />
        </div>
      );
  }
}

function RowButtons({ onRemove, onUp }: { onRemove: () => void; onUp?: () => void }) {
  const { t } = useT();
  return (
    <div className="flex gap-1">
      {onUp && <button type="button" className="btn-secondary px-2" onClick={onUp} aria-label={t('Move up')}>↑</button>}
      <button type="button" className="btn-secondary px-2" onClick={onRemove} aria-label={t('Remove')}>✕</button>
    </div>
  );
}

function ScheduleEditor({ field, value, onChange, error }: { field: Field; value: any[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  const set = (i: number, k: string, v: string) => onChange(value.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      <div className="space-y-2">
        {value.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_2fr_auto] gap-2">
            <input className="input" aria-label={t('Day')} placeholder={t('Sunday')} value={row.day ?? ''} onChange={(e) => set(i, 'day', e.target.value)} />
            <input className="input" aria-label={t('Time')} placeholder="9:00 AM" value={row.time ?? ''} onChange={(e) => set(i, 'time', e.target.value)} />
            <input className="input" aria-label={t('Description')} placeholder={t('Worship service')} value={row.label ?? ''} onChange={(e) => set(i, 'label', e.target.value)} />
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        ))}
      </div>
      <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...value, { day: '', time: '', label: '' }])}>{t('Add service time')}</button>
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

function GalleryEditor({ field, value, onChange, error }: { field: Field; value: any[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      <ul className="grid gap-3 sm:grid-cols-2">
        {value.map((g, i) => (
          <li key={i} className="flex gap-2 rounded-md border border-slate-200 p-2">
            <img src={g.url} alt="" className="h-16 w-16 rounded object-cover" />
            <div className="flex-1">
              <input className="input" aria-label={t('Alt text')} placeholder={t('Describe the photo')} value={g.alt ?? ''}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} />
            </div>
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))}
              onUp={i > 0 ? () => onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x))) : undefined} />
          </li>
        ))}
      </ul>
      <div className="mt-2">
        <MediaPicker accept="image" label={t('Add photo')} onPick={(m) => onChange([...value, { url: m.url, alt: m.alt ?? '' }])} />
      </div>
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

function StringListEditor({ field, value, onChange, error }: { field: Field; value: string[]; onChange: (v: string[]) => void; error?: string }) {
  const { t } = useT();
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      <div className="space-y-2">
        {value.map((s, i) => (
          <div key={i} className="flex gap-2">
            <textarea className="input min-h-16" aria-label={`${field.label} ${i + 1}`} value={s} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        ))}
      </div>
      <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...value, ''])}>{t('Add')}</button>
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

function LinksEditor({ field, value, onChange, error }: { field: Field; value: { label: string; href: string }[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  const set = (i: number, k: string, v: string) => onChange(value.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      <div className="space-y-2">
        {value.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2">
            <input className="input" aria-label={t('Label')} placeholder={t('Label')} value={l.label} onChange={(e) => set(i, 'label', e.target.value)} />
            <input className="input" aria-label={t('Link')} placeholder={t('/page or https://…')} value={l.href} onChange={(e) => set(i, 'href', e.target.value)} />
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        ))}
      </div>
      <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...value, { label: '', href: '' }])}>{t('Add link')}</button>
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

/** Footer columns: each has a heading and its own list of links. */
function LinkColumnsEditor({ field, value, onChange, error }: { field: Field; value: { title: string; links: { label: string; href: string }[] }[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  const setCol = (i: number, col: (typeof value)[number]) => onChange(value.map((c, j) => (j === i ? col : c)));
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      {field.help && <p className="mb-2 text-sm text-slate-600">{field.help}</p>}
      <div className="space-y-4">
        {value.map((col, i) => (
          <div key={i} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex gap-2">
              <input className="input" aria-label={t('Column {n} heading', { n: i + 1 })} placeholder={t('Column heading, e.g. Quick links')} value={col.title}
                onChange={(e) => setCol(i, { ...col, title: e.target.value })} />
              <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))}
                onUp={i > 0 ? () => onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x))) : undefined} />
            </div>
            <LinksEditor field={{ name: `col${i}`, label: t('Links'), type: 'links' }} value={col.links ?? []} onChange={(links) => setCol(i, { ...col, links })} />
          </div>
        ))}
      </div>
      {value.length < 3 && (
        <button type="button" className="btn-secondary mt-3" onClick={() => onChange([...value, { title: '', links: [] }])}>{t('Add column')}</button>
      )}
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

/** Any number of social profiles; each platform gets its own icon on the website. */
function SocialProfilesEditor({ field, value, onChange, error }: { field: Field; value: { platform: string; href: string; label?: string | null }[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  const set = (i: number, k: string, v: string) => onChange(value.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      {field.help && <p className="mb-2 text-sm text-slate-600">{field.help}</p>}
      <div className="space-y-2">
        {value.map((row, i) => (
          <div key={i} className="grid grid-cols-[auto_10rem_1fr_auto] items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-700">
              <SocialIcon platform={row.platform as any} />
            </span>
            <Select aria-label={t('Platform')} value={row.platform} onChange={(v) => set(i, 'platform', v)}
              options={SOCIAL_PLATFORMS.map((p) => ({ value: p, label: SOCIAL_LABELS[p] }))} />
            <input className="input" type="url" aria-label={t('Profile link')} placeholder="https://" value={row.href} onChange={(e) => set(i, 'href', e.target.value)} />
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))}
              onUp={i > 0 ? () => onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x))) : undefined} />
          </div>
        ))}
      </div>
      <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...value, { platform: 'facebook', href: '' }])}>{t('Add social profile')}</button>
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

function StatsEditor({ field, value, onChange, error }: { field: Field; value: { value: string; label: string }[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  const set = (i: number, k: string, v: string) => onChange(value.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      {field.help && <p className="mb-2 text-sm text-slate-600">{field.help}</p>}
      <div className="space-y-2">
        {value.map((row, i) => (
          <div key={i} className="grid grid-cols-[8rem_1fr_auto] items-center gap-2">
            <input className="input" aria-label={t('Number')} placeholder={t('e.g. 500+')} maxLength={20} value={row.value} onChange={(e) => set(i, 'value', e.target.value)} />
            <input className="input" aria-label={t('Label')} placeholder={t('e.g. Members')} maxLength={60} value={row.label} onChange={(e) => set(i, 'label', e.target.value)} />
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))}
              onUp={i > 0 ? () => onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x))) : undefined} />
          </div>
        ))}
      </div>
      {value.length < 4 && <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...value, { value: '', label: '' }])}>{t('Add counter')}</button>}
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

/** Numbered title + short description pairs, e.g. a ministry's focus areas. */
function FocusAreasEditor({ field, value, onChange, error }: { field: Field; value: { title: string; text: string }[]; onChange: (v: any[]) => void; error?: string }) {
  const { t } = useT();
  const set = (i: number, k: string, v: string) => onChange(value.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  return (
    <fieldset>
      <legend className="label">{field.label}</legend>
      {field.help && <p className="mb-2 text-sm text-slate-600">{field.help}</p>}
      <ol className="space-y-3">
        {value.map((row, i) => (
          <li key={i} className="flex gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-semibold text-slate-500 ring-1 ring-slate-200">{String(i + 1).padStart(2, '0')}</span>
            <div className="min-w-0 flex-1 space-y-2">
              <input className="input" aria-label={t('Focus area {n} title', { n: i + 1 })} placeholder={t('e.g. Discipleship')} maxLength={80} value={row.title} onChange={(e) => set(i, 'title', e.target.value)} />
              <textarea className="input min-h-[4.5rem]" aria-label={t('Focus area {n} description', { n: i + 1 })} placeholder={t('One or two sentences about this area')} maxLength={400} value={row.text} onChange={(e) => set(i, 'text', e.target.value)} />
            </div>
            <RowButtons onRemove={() => onChange(value.filter((_, j) => j !== i))}
              onUp={i > 0 ? () => onChange(value.map((x, j) => (j === i - 1 ? value[i] : j === i ? value[i - 1] : x))) : undefined} />
          </li>
        ))}
      </ol>
      {value.length < 8 && <button type="button" className="btn-secondary mt-2" onClick={() => onChange([...value, { title: '', text: '' }])}>{t('Add focus area')}</button>}
      <FieldError error={error} t={t} />
    </fieldset>
  );
}

/** Icon and one-line explanation for each form section heading (keyed and written in English; translated when shown). */
const SECTION_META: Record<string, { icon: string; text?: string; collapsed?: boolean }> = {
  Details: { icon: 'file', text: 'The essentials people see first.' },
  Image: { icon: 'image', text: 'Shown on cards and at the top of the page.' },
  Media: { icon: 'music', text: 'Audio recording and video of the sermon.' },
  Transcript: { icon: 'file', text: 'Full text of the sermon, for reading and search.', collapsed: true },
  'Search engines': { icon: 'globe', text: 'How this page appears on Google and when shared. Optional.', collapsed: true },
  'When and where': { icon: 'events', text: 'Date, time and place.' },
  Organizer: { icon: 'ministries', text: 'The ministry running this event.' },
  'Registration and contact': { icon: 'link', text: 'How people sign up or ask questions.' },
  Target: { icon: 'campaigns', text: 'Goal and dates of the campaign.' },
  Payment: { icon: 'donations', text: 'How people can give to this campaign.' },
  Photo: { icon: 'image', text: 'A friendly, recent photo works best.' },
  Contact: { icon: 'user', text: 'Only shown publicly if you allow it.' },
  Profile: { icon: 'user', text: 'Shown on sermon pages.' },
  Services: { icon: 'clock', text: 'Regular service times.' },
  'Location and contact': { icon: 'globe', text: 'Address, map and contact details.' },
  Images: { icon: 'image', text: 'Banner, logo and gallery.' },
  'Contact details': { icon: 'phone', text: 'How the church can reach them.' },
  'Church journey': { icon: 'star', text: 'Faith steps and membership.' },
  'Page sections': { icon: 'file', text: 'Optional sections on the ministry page. Empty ones are hidden.' },
  'Meeting and contact': { icon: 'clock', text: 'When the ministry meets and who to write to.' },
  'Service times': { icon: 'clock' },
  'Wider church': { icon: 'branches' },
  Identity: { icon: 'star' },
  History: { icon: 'file' },
  'About us': { icon: 'info' },
  'Pastor\'s message': { icon: 'user' },
  Giving: { icon: 'donations' },
};

function SectionIcon({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
      <MIcon name={name} size={16} />
    </span>
  );
}

/**
 * Renders fields grouped by `section`. Sections are divided by lines: heading on top, fields under it in a
 * two-column grid (short inputs side by side). `first` names the opening section when its fields have no section.
 * `wide`: the form has the whole page width, so short inputs go three to a row on very large screens.
 * Rarely used sections (SEO, transcript) start folded unless they already hold something.
 */
export function FieldGroups({ fields, values, setValue, errors, first, wide = false }: { fields: Field[]; values: Record<string, any>; setValue: (k: string, v: any) => void; errors: Record<string, string>; first?: { title: string; icon: string; text?: string }; wide?: boolean }) {
  const { t } = useT();
  const groups: { title?: string; fields: Field[] }[] = [];
  for (const f of fields.filter((f) => !f.when || f.when(values))) {
    const last = groups[groups.length - 1];
    if (!last || (f.section && f.section !== last.title)) groups.push({ title: f.section, fields: [f] });
    else last.fields.push(f);
  }
  return (
    <div className="stack">
      {groups.map((g, gi) => {
        const title = g.title ?? first?.title ?? 'Details';
        const meta: (typeof SECTION_META)[string] | undefined = !g.title && first ? first : SECTION_META[title];
        const hasError = g.fields.some((f) => errors[f.name]);
        const hasValue = g.fields.some((f) => { const v = values[f.name]; return Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && v !== '' && v !== false; });
        const spans = fieldSpans(g.fields, wide);
        const grid = (
          <div className="grid gap-x-5 gap-y-5 px-5 pt-5 pb-7 sm:grid-cols-6 sm:px-6">
            {g.fields.map((f, i) => (
              <div key={f.name} className={`min-w-0 ${spans[i]}`}>
                <FieldInput field={f} value={values[f.name]} onChange={(v) => setValue(f.name, v)} error={errors[f.name]} />
              </div>
            ))}
          </div>
        );
        const heading = (
          <div className="flex min-w-0 items-center gap-3">
            <SectionIcon name={meta?.icon ?? 'file'} />
            <div className="min-w-0">
              <h2 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t(title)}</h2>
              {meta?.text && <p className="text-xs text-slate-500">{t(meta.text)}</p>}
            </div>
          </div>
        );
        if (meta?.collapsed) {
          return (
            <details key={gi} open={hasError || hasValue} className="group/sec">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2 sm:px-6 [&::-webkit-details-marker]:hidden">
                {heading}
                <MIcon name="right" size={18} className="shrink-0 text-slate-400 transition-transform group-open/sec:rotate-90" />
              </summary>
              {grid}
            </details>
          );
        }
        return (
          <section key={gi}>
            <div className="px-5 pt-6 sm:px-6">{heading}</div>
            {grid}
          </section>
        );
      })}
    </div>
  );
}

/** On/off switch with a label and optional explanation (replaces bare checkboxes). */
export function Toggle({ id, checked, onChange, label, description, disabled }: { id?: string; checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; disabled?: boolean }) {
  return (
    <label htmlFor={id} className={`flex ${description ? 'items-start' : 'items-center'} justify-between gap-4 rounded-lg border p-4 transition-colors border-slate-200 bg-white hover:border-slate-300 ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink-900">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input id={id} type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)}
          className="peer !h-6 !w-11 !rounded-full !border-0 !bg-slate-300 !bg-none !shadow-none transition-colors checked:!bg-brand-700" />
        <span className="pointer-events-none absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" aria-hidden />
      </span>
    </label>
  );
}

const fileName = (url: string) => decodeURIComponent(url.split('?')[0].split('/').pop() ?? url);

/** Shows what is chosen (image preview, audio player or file chip) with Replace / Remove, or an empty drop area. */
function MediaField({ id, accept, value, onChange, disabled, describedBy }: { id: string; accept?: Field['accept']; value: string; onChange: (v: string) => void; disabled?: boolean; describedBy?: string }) {
  const { t } = useT();
  const [showUrl, setShowUrl] = useState(false);
  const isImage = accept === 'image' || /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(value);
  const isAudio = accept === 'audio' || /\.(mp3|m4a|wav|ogg)(\?|$)/i.test(value);
  const empty = accept === 'image' ? t('No image yet') : accept === 'audio' ? t('No audio file yet') : t('No file yet');
  const chooseLabel = accept === 'image' ? t('Choose or upload an image') : accept === 'audio' ? t('Choose or upload an audio file') : t('Choose or upload a file');
  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center">
          {isImage ? (
            <img src={value} alt="" className="h-28 w-full rounded-md object-cover ring-1 ring-slate-200 sm:w-44" />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 ring-1 ring-slate-200"><MIcon name={isAudio ? 'music' : 'file'} size={24} /></span>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate text-sm font-medium text-ink-900" title={value}>{fileName(value)}</p>
            {isAudio && <audio controls preload="none" src={value} className="h-9 w-full" />}
            {!disabled && (
              <div className="flex flex-wrap gap-2">
                <MediaPicker accept={accept} onPick={(m) => onChange(m.url)} label={t('Replace')} />
                <a href={value} target="_blank" rel="noreferrer" className="btn-secondary !px-3 !py-1.5 text-xs"><MIcon name="external" size={13} /> {t('Open')}</a>
                <button type="button" className="btn !px-3 !py-1.5 text-xs text-red-700 hover:bg-red-50" onClick={() => onChange('')}><MIcon name="x" size={13} /> {t('Remove')}</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3 transition-colors hover:border-brand-700/40">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-slate-400 ring-1 ring-slate-200"><MIcon name={accept === 'audio' ? 'music' : accept === 'image' ? 'image' : 'upload'} size={20} /></span>
          <p className="min-w-0 flex-1 text-sm text-slate-600">{empty}</p>
          {!disabled && <MediaPicker accept={accept} onPick={(m) => onChange(m.url)} label={chooseLabel} />}
        </div>
      )}
      {!disabled && (
        showUrl || (value && !value.includes('/')) ? (
          <input id={id} type="url" className="input text-sm" value={value} aria-describedby={describedBy} placeholder="https://…" onChange={(e) => onChange(e.target.value)} />
        ) : (
          <button type="button" className="text-xs font-semibold text-slate-500 hover:text-brand-700" onClick={() => setShowUrl(true)}>{t('or paste a link instead')}</button>
        )
      )}
    </div>
  );
}

interface SpeakerOption { id: string; name: string; title?: string | null; guest?: boolean; affiliation?: string | null }

/**
 * Preacher picker for sermons: the church's own preachers, or an invited guest. A guest who is not in the
 * list yet can be added right here (name, title, church) without leaving the sermon.
 */
function SpeakerField({ id, value, onChange }: { id: string; value: string | null; onChange: (v: string | null) => void }) {
  const { t } = useT();
  const { data, reload } = useApi<{ items: SpeakerOption[] }>('/manage/speakers?pageSize=200&sort=name&dir=asc');
  const speakers = data?.items ?? [];
  const selected = speakers.find((s) => s.id === value);
  const [mode, setMode] = useState<'church' | 'guest'>('church');
  const [adding, setAdding] = useState(false);
  // Open the tab of whoever is selected once the list has loaded.
  const [synced, setSynced] = useState(false);
  if (!synced && selected) { setSynced(true); if (selected.guest) setMode('guest'); }
  const list = speakers.filter((s) => !!s.guest === (mode === 'guest'));

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <div role="tablist" aria-label={t('Preacher type')} className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
        {(['church', 'guest'] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setAdding(false); }}
            className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition ${mode === m ? 'bg-white text-ink-900 shadow-sm' : 'text-slate-500 hover:text-ink-900'}`}>
            <MIcon name={m === 'church' ? 'user' : 'userPlus'} size={15} />
            {m === 'church' ? t('Church preacher') : t('Guest preacher')}
          </button>
        ))}
      </div>

      {!adding && (
        <Select id={id} value={selected && !!selected.guest === (mode === 'guest') ? selected.id : ''} onChange={(v) => onChange(v || null)}
          options={[
            { value: '', label: list.length ? (mode === 'guest' ? t('Choose a guest preacher…') : t('Choose a preacher…')) : mode === 'guest' ? t('No guest preachers yet — add one below') : t('No preachers yet') },
            ...list.map((s) => ({ value: s.id, label: s.name, hint: [s.title, s.affiliation].filter(Boolean).join(' · ') || undefined })),
          ]} />
      )}

      {selected && !adding && (
        <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-semibold ${selected.guest ? 'bg-gold-400/20 text-amber-800' : 'bg-brand-50 text-brand-700'}`}>
            {selected.name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate font-semibold text-ink-900">{selected.name}</p>
            <p className="truncate text-xs text-slate-500">{selected.guest ? (selected.affiliation ? t('Guest preacher from {church}', { church: selected.affiliation }) : t('Guest preacher')) : selected.title ?? t('Church preacher')}</p>
          </div>
          <button type="button" className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700" aria-label={t('Clear preacher')} onClick={() => onChange(null)}><MIcon name="x" size={15} /></button>
        </div>
      )}

      {mode === 'guest' && (adding ? (
        <NewGuestPreacher
          onCancel={() => setAdding(false)}
          onCreated={async (s) => { await reload(); onChange(s.id); setAdding(false); }}
        />
      ) : (
        <button type="button" onClick={() => setAdding(true)}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand-700 hover:bg-brand-50/40 hover:text-brand-700">
          <MIcon name="plus" size={15} /> {t('Add a new guest preacher')}
        </button>
      ))}
    </div>
  );
}

/** Inline panel (not a <form>: it sits inside the sermon form) to add an invited preacher. */
function NewGuestPreacher({ onCreated, onCancel }: { onCreated: (s: SpeakerOption) => void | Promise<void>; onCancel: () => void }) {
  const { t } = useT();
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const { run, pending, error, setError } = useSubmit();
  const toast = useToast();
  async function create() {
    if (!name.trim()) return setError(t('Enter the guest preacher’s name.'));
    let created: SpeakerOption | undefined;
    const ok = await run(async () => {
      created = await api<SpeakerOption>('/manage/speakers', { method: 'POST', json: { name: name.trim(), title: title.trim() || null, affiliation: affiliation.trim() || null, guest: true } });
    });
    if (ok && created) {
      toast.success(t('Added {name} as a guest preacher', { name: created.name }));
      await onCreated(created);
    }
  }
  return (
    <div className="space-y-3 rounded-lg border border-gold-400/40 bg-gold-400/5 p-4"
      onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void create(); } }}>
      <p className="flex items-center gap-2 text-sm font-semibold text-ink-900"><MIcon name="userPlus" size={16} className="text-amber-700" /> {t('New guest preacher')}</p>
      <FormAlert error={error} onDismiss={() => setError(null)} />
      <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="guest-name">{t('Full name')} <span className="text-red-700" aria-hidden>*</span></label>
          <input id="guest-name" className="input" autoFocus maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Pastor Daniel Mekonnen')} />
        </div>
        <div>
          <label className="label" htmlFor="guest-title">{t('Title or role')}</label>
          <input id="guest-title" className="input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Evangelist')} />
        </div>
        <div>
          <label className="label" htmlFor="guest-from">{t('Church or ministry')}</label>
          <input id="guest-from" className="input" maxLength={200} value={affiliation} onChange={(e) => setAffiliation(e.target.value)} placeholder={t('e.g. MKC Bole Church')} />
        </div>
      </fieldset>
      <div className="flex justify-end gap-2">
        <button type="button" className="btn-secondary !py-2" onClick={onCancel} disabled={pending}>{t('Cancel')}</button>
        <SubmitButton type="button" className="btn-primary !py-2" pending={pending} pendingLabel={t('Adding…')} onClick={() => void create()}>{t('Add and select')}</SubmitButton>
      </div>
    </div>
  );
}

export function useFormState(initial: Record<string, any>) {
  const [values, setValues] = useState(initial);
  const setValue = (k: string, v: any) => setValues((prev) => ({ ...prev, [k]: v }));
  return { values, setValues, setValue };
}
