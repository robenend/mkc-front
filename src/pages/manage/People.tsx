import { useState } from 'react';
import { api, useApi } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useT } from '../../lib/i18n';
import { Spinner, SubmitButton, useAction, useToast } from '../../components/feedback';
import { MIcon } from './ManageLayout';

/** Creates a one-time Telegram link for a person and offers ways to send it to them. */
export function TelegramLinkCard({ endpoint, connected, name, compact }: { endpoint: string; connected: boolean; name: string; compact?: boolean }) {
  const toast = useToast();
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [off, setOff] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const r = await api<{ url: string | null; enabled: boolean }>(endpoint, { method: 'POST' });
      if (!r.url) setOff(true);
      setUrl(r.url);
    } catch (e) {
      toast.error(e, t('Could not create a link.'));
    } finally {
      setBusy(false);
    }
  }

  const first = name.split(' ')[0];
  const message = url ? t('Hello {name}, please open this link to receive class reminders and church updates on Telegram: {url}', { name: first, url }) : '';

  return (
    <div className={compact ? 'space-y-2' : 'card space-y-4 p-5'}>
      {!compact && (
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white"><MIcon name="send" size={17} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-[0.9375rem] font-semibold text-ink-900">{t('Telegram')}</h2>
              {connected && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t('Connected')}</span>}
            </div>
            <p className="mt-0.5 text-[0.8125rem] text-slate-500">{connected ? t('{name} gets reminders and updates on Telegram.', { name: first }) : t('Not connected yet.')}</p>
          </div>
        </div>
      )}
      {off ? (
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 ring-1 ring-amber-200">{t('The Telegram bot isn’t set up yet. Ask an administrator to add the bot token.')}</p>
      ) : url ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <code className="min-w-0 flex-1 truncate text-xs text-slate-700">{url}</code>
            <button type="button" className="rounded-md p-1.5 text-slate-500 hover:bg-white hover:text-ink-900" aria-label={t('Copy message with link')} title={t('Copy message with link')}
              onClick={() => void navigator.clipboard?.writeText(message).then(() => toast.success(t('Message with link copied')))}>
              <MIcon name="copy" size={14} />
            </button>
          </div>
          <p className="text-xs text-slate-500">{t('Send it to {name} by SMS or Telegram. It works once and connects their Telegram to the church bot.', { name: first })}</p>
        </div>
      ) : (
        <SubmitButton type="button" className={compact ? 'btn-secondary w-full !py-2' : connected ? 'btn w-full border border-sky-200 bg-sky-50 text-sky-800 hover:border-sky-300 hover:bg-sky-100' : 'btn w-full bg-sky-700 text-white hover:bg-sky-800'} pending={busy} pendingLabel={t('Creating…')} onClick={() => void create()}>
          <MIcon name="link" size={14} /> {connected ? t('New Telegram link') : t('Create Telegram link')}
        </SubmitButton>
      )}
    </div>
  );
}

/** People list cell: sends a test Telegram message to someone who has connected the bot. */
export function TelegramTestCell({ person }: { person: { id: string; fullName: string; telegramChatId?: string | null } }) {
  const { can } = useAuth();
  const { t } = useT();
  const { run, pending } = useAction();
  if (!person.telegramChatId) return <span className="text-xs text-slate-400">{t('No Telegram')}</span>;
  if (!can('people', 'update')) return <span className="text-xs text-sky-600">{t('Telegram ✓')}</span>;
  const label = t('Send a test message to {name}', { name: person.fullName });
  return (
    <button type="button" className="btn-row" disabled={!!pending} aria-busy={!!pending} aria-label={label} title={label}
      onClick={() => void run(person.id, () => api(`/manage/people/${person.id}/test-message`, { method: 'POST' }), t('Test message sent to {name}', { name: person.fullName }))}>
      {pending ? <Spinner className="h-3.5 w-3.5" /> : <MIcon name="send" size={14} />} {pending ? t('Sending…') : t('Send test')}
    </button>
  );
}

export function PersonAside({ person }: { person: { id: string; fullName: string; telegramChatId?: string | null } }) {
  const { can } = useAuth();
  if (!can('people', 'update')) return null;
  return <TelegramLinkCard endpoint={`/manage/people/${person.id}/telegram-link`} connected={!!person.telegramChatId} name={person.fullName} />;
}

/** Shown on "Register a new person" when it was opened from a class's Students tab. */
export function RegisterForClassNote({ classId }: { classId: string }) {
  const { t } = useT();
  const { data } = useApi<{ name: string; course: { name: string } }>(`/manage/classes/${classId}`);
  return (
    <div className="flex items-start gap-3 rounded-lg border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm text-ink-900">
      <span className="mt-0.5 text-brand-700"><MIcon name="classes" size={17} /></span>
      <p>
        {data
          ? t('Registering a student for {class} ({course}). When you save, they are added to the class and you go back to it.', { class: data.name, course: data.course.name })
          : t('Registering a student for your class. When you save, they are added to the class and you go back to it.')}
      </p>
    </div>
  );
}

/** After registering someone from a class or group, add them to it and return there. */
export async function enrolAfterRegister(saved: { id: string; fullName: string }, params: URLSearchParams) {
  const groupId = params.get('group');
  if (groupId && /^[\w-]{1,40}$/.test(groupId)) {
    await api(`/manage/groups/${groupId}/members`, { method: 'POST', json: { personIds: [saved.id] } });
    return `/manage/groups/${groupId}`;
  }
  const classId = params.get('class');
  if (!classId || !/^[\w-]{1,40}$/.test(classId)) return null;
  await api(`/manage/classes/${classId}/members`, { method: 'POST', json: { personId: saved.id } });
  return `/manage/classes/${classId}?tab=members`;
}
