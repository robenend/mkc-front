import { FormEvent, useEffect, useState } from 'react';
import { FormAlert, SubmitButton, useSubmit, useToast } from '../../components/feedback';
import { api, useApi } from '../../lib/api';
import { MIcon } from './ManageLayout';
import { ROLE_LABELS, useAuth } from '../../lib/auth';
import { useT } from '../../lib/i18n';
import { useLanguages } from '../../lib/site';
import { DetailList, PageHeader, Panel } from './kit';
import { Avatar } from './cells';

export default function Account() {
  const { me } = useAuth();
  const { t } = useT();
  const { run, pending, error, setError } = useSubmit();
  const toast = useToast();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('newPassword') !== f.get('confirm')) return setError(t('The new passwords do not match.'));
    const ok = await run(() => api('/auth/password', { method: 'POST', json: { currentPassword: f.get('currentPassword'), newPassword: f.get('newPassword') } }));
    if (ok) {
      form.reset();
      toast.success(t('Password changed. Your other sessions have been signed out.'));
    }
  }
  return (
    <div>
      <PageHeader title={t('Your account')} description={t('Your profile, language, notifications and password.')} />
      <div className="stack">
      <Panel title={t('Profile')} description={t('Ask an administrator to change your name or role.')}>
        {me && (
          <div className="mb-4 flex min-w-0 items-center gap-4 border-b border-slate-100 pb-4">
            <Avatar name={me.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-900">{me.name}</p>
              <p className="truncate text-xs font-medium text-slate-500">{t(ROLE_LABELS[me.role])}</p>
            </div>
          </div>
        )}
        <DetailList items={[
          { label: t('Name'), value: me?.name },
          { label: t('Email'), value: me?.email && <span className="break-all">{me.email}</span> },
          { label: t('Role'), value: me && t(ROLE_LABELS[me.role]) },
        ]} />
      </Panel>
      <LanguageCard />
      <TelegramCard />
      <Panel title={t('Change password')} description={t('Changing your password signs you out on your other devices.')}>
        <form onSubmit={onSubmit} aria-busy={pending}>
          <fieldset disabled={pending} className="min-w-0 space-y-4">
            <legend className="sr-only">{t('Change password')}</legend>
            <FormAlert error={error} onDismiss={() => setError(null)} />
            <div><label className="label" htmlFor="pw-current">{t('Current password')}</label><input id="pw-current" name="currentPassword" type="password" autoComplete="current-password" required className="input" placeholder={t('Your current password')} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="pw-new">{t('New password')}</label><input id="pw-new" name="newPassword" type="password" autoComplete="new-password" minLength={12} required className="input" placeholder={t('At least 12 characters')} /></div>
              <div><label className="label" htmlFor="pw-confirm">{t('Confirm new password')}</label><input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" required className="input" placeholder={t('Type the new password again')} /></div>
              <p className="-mt-2 text-xs text-slate-500 sm:col-span-2">{t('At least 12 characters with letters and numbers.')}</p>
            </div>
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <SubmitButton pending={pending} pendingLabel={t('Changing password…')}>{t('Change password')}</SubmitButton>
            </div>
          </fieldset>
        </form>
      </Panel>
      </div>
    </div>
  );
}

/** Interface language for this browser; applies to both the public website and the management area. */
function LanguageCard() {
  const { t, lang, setLang } = useT();
  const languages = useLanguages();
  const toast = useToast();
  // Also saved to the account, so Telegram notifications arrive in the same language.
  const choose = (code: typeof lang) => {
    setLang(code);
    api('/auth/language', { method: 'POST', json: { language: code } }).catch(() => toast.error(t('Couldn’t save the language for your Telegram messages. Try again.')));
  };
  return (
    <Panel title={t('Language')} description={t('Applies to this browser, for both the website and the management area. Your Telegram notifications use it too.')}>
      <fieldset className="min-w-0">
        <legend className="sr-only">{t('Interface language')}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {languages.map((l) => {
            const on = l.code === lang;
            return (
              <label key={l.code} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${on ? 'border-brand-700/40 bg-brand-50/50 ring-1 ring-brand-700/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <input type="radio" name="ui-language" value={l.code} checked={on} onChange={() => choose(l.code)} className="shrink-0" />
                <span className="min-w-0">
                  <span lang={l.code} className="block truncate text-sm font-semibold text-ink-900">{l.name}</span>
                  {l.hint && <span className="block truncate text-xs text-slate-500">{l.hint}</span>}
                </span>
                {on && <MIcon name="check" size={16} className="ml-auto shrink-0 text-brand-700" />}
              </label>
            );
          })}
        </div>
        {languages.length < 3 && <p className="mt-3 text-xs text-slate-500">{t('Only the languages your church offers are listed. Administrators choose them under Settings → Language.')}</p>}
      </fieldset>
    </Panel>
  );
}

/** Connect this staff account to the church Telegram bot, to get notifications there. */
function TelegramCard() {
  const { t } = useT();
  const { data, setData, reload } = useApi<{ enabled: boolean; connected: boolean }>('/manage/telegram');
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  // After opening the bot, check every few seconds until the account is connected.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void reload(), 3000);
    const stop = setTimeout(() => setWaiting(false), 3 * 60_000);
    return () => { clearInterval(timer); clearTimeout(stop); };
  }, [waiting, reload]);
  useEffect(() => {
    if (waiting && data?.connected) { setWaiting(false); toast.success(t('Telegram connected')); }
  }, [waiting, data?.connected, toast, t]);

  async function connect() {
    setBusy(true);
    try {
      const r = await api<{ url: string | null }>('/manage/telegram/link', { method: 'POST' });
      if (r.url) { window.open(r.url, '_blank', 'noopener'); setWaiting(true); }
    } catch (e) {
      toast.error(e, t('Could not start the connection.'));
    } finally {
      setBusy(false);
    }
  }
  async function disconnect() {
    setBusy(true);
    try {
      await api('/manage/telegram', { method: 'DELETE' });
      setData({ enabled: true, connected: false });
      toast.success(t('Telegram disconnected'));
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600"><MIcon name="send" size={18} /></span>
      <div className="min-w-0 flex-1">
        <h2 className="flex flex-wrap items-center gap-2 font-display text-[0.9375rem] font-semibold text-ink-900">
          {t('Telegram notifications')}
          {data?.connected && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700">{t('Connected')}</span>}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          {!data ? t('Checking…')
            : !data.enabled ? t('The church Telegram bot is not set up yet.')
            : data.connected ? t('Connected. Approvals, assigned requests and class changes also arrive on Telegram.')
            : waiting ? t('Press Start in Telegram to finish connecting…')
            : t('Get your notifications on Telegram as well as here.')}
        </p>
      </div>
      {data?.enabled && (data.connected ? (
        <SubmitButton type="button" className="btn-secondary" pending={busy} pendingLabel={t('Disconnecting…')} onClick={() => void disconnect()}>{t('Disconnect')}</SubmitButton>
      ) : (
        <SubmitButton type="button" className="btn-primary" pending={busy || waiting} pendingLabel={waiting ? t('Waiting…') : t('Opening…')} onClick={() => void connect()}>{t('Connect Telegram')}</SubmitButton>
      ))}
    </section>
  );
}
