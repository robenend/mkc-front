import { useState } from 'react';
import { useT } from '../../lib/i18n';
import { BackButton, initials, MIcon, usePageTitle } from './ManageLayout';
import { Badge } from './Classes';
import { Panel } from './kit';

export interface StaffRecord {
  id: string;
  name: string;
  position: string;
  bio: string | null;
  photoUrl: string | null;
  photoAlt: string | null;
  email: string | null;
  phone: string | null;
  showContact: boolean;
  published: boolean;
  ministry: { id: string; name: string } | null;
  updatedAt: string;
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const { t } = useT();
  const [done, setDone] = useState(false);
  const text = done ? t('Copied') : t('Copy {what}', { what: label });
  return (
    <button
      type="button"
      onClick={() => void navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      className="rounded-md p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink-900"
      aria-label={t('Copy {what}', { what: label })}
      title={text}
    >
      <MIcon name={done ? 'check' : 'copy'} size={15} />
    </button>
  );
}

function ContactRow({ icon, label, value, href }: { icon: string; label: string; value: string | null; href: string }) {
  const { t } = useT();
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><MIcon name={icon} size={16} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        {value ? (
          <a href={href} className="block truncate text-sm font-semibold text-ink-900 hover:text-brand-700">{value}</a>
        ) : (
          <p className="text-sm text-slate-400">{t('Not recorded')}</p>
        )}
      </div>
      {value && <CopyButton value={value} label={label} />}
    </div>
  );
}

/** Read-only profile for staff who may look up, but not edit, leadership details. */
export function StaffProfileView({ item }: { item: StaffRecord }) {
  const { t } = useT();
  usePageTitle(item.name);
  return (
    <div>
      <div className="border-b border-slate-200 px-3 py-3"><BackButton to="/manage/staff" label={t('Leadership & staff')} /></div>
      <div className="split">
        <section className="card min-w-0 overflow-hidden">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
            {item.photoUrl ? (
              <img src={item.photoUrl} alt={item.photoAlt ?? item.name} className="h-24 w-24 shrink-0 rounded-lg object-cover ring-1 ring-slate-200 sm:h-28 sm:w-28" />
            ) : (
              <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-display text-3xl font-semibold text-slate-500 ring-1 ring-slate-200 sm:h-28 sm:w-28">
                {initials(item.name)}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-brand-700">{item.position}</p>
              <h1 className="mt-1 break-words">{item.name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {item.ministry && (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    <MIcon name="ministries" size={13} /> {item.ministry.name}
                  </span>
                )}
                {item.published ? <Badge tone="emerald">{t('On the website')}</Badge> : <Badge>{t('Not on the website')}</Badge>}
              </div>
            </div>
          </div>
          <div className="border-t border-slate-100 p-5 sm:p-6">
            <h2 className="mb-2 text-sm font-semibold text-ink-900">{t('About')}</h2>
            {item.bio ? (
              <p className="max-w-3xl text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-ink-900">{item.bio}</p>
            ) : (
              <p className="text-sm text-slate-400">{t('No biography yet.')}</p>
            )}
          </div>
        </section>

        <aside className="side"><div className="stack">
          <Panel title={t('Contact details')}>
            <div className="space-y-3">
              <ContactRow icon="mail" label={t('Email')} value={item.email} href={`mailto:${item.email}`} />
              <ContactRow icon="phone" label={t('Phone')} value={item.phone} href={`tel:${item.phone?.replace(/\s+/g, '')}`} />
              <p className="text-xs text-slate-500">
                {item.showContact ? t('These details are also shown on the public website.') : t('For staff use only: not shown on the public website.')}
              </p>
            </div>
          </Panel>
          <p className="flex items-start gap-2 p-5 text-xs text-slate-500">
            <MIcon name="info" size={15} className="mt-px shrink-0 text-slate-400" />
            {t('View only. Ask an administrator if any of these details need changing.')}
          </p>
        </div></aside>
      </div>
    </div>
  );
}
