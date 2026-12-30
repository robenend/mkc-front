import { FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { FormAlert, SubmitButton, useAction, useSubmit, useToast } from '../../components/feedback';
import { ErrorState } from '../../components/ui';
import { api, useApi } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { Avatar } from './cells';
import { useConfirm } from './confirm';
import { EmptyState, PageHeader, Panel } from './kit';
import { MIcon } from './ManageLayout';
import { FormSkeleton, TableSkeleton } from './skeletons';

interface PersonRow { id: string; fullName: string; phone: string | null; gender: 'MALE' | 'FEMALE' | null; age: number | null; telegram: boolean }
interface GroupRow { id: string; name: string; description: string | null; people: number; classes: number }
interface Group { id: string; name: string; description: string | null; members: PersonRow[]; classes: { id: string; title: string }[]; canEdit: boolean; canDelete: boolean; added?: number; enrolled?: { added: number; sent: number } }

export function GroupsList() {
  const { t } = useT();
  const { data, error, loading, reload } = useApi<{ items: GroupRow[]; canCreate: boolean }>('/manage/groups');
  const create = data?.canCreate && <Link to="/manage/groups/new" className="btn-primary"><MIcon name="plus" size={16} /> {t('New group')}</Link>;
  return (
    <div className="space-y-6">
      <PageHeader title={t('Groups')} description={t('Put people together, such as the youth or the choir, and invite them to a class in one step.')} actions={create} />
      {loading && !data ? <TableSkeleton columns={3} /> : error ? <ErrorState error={error} onRetry={reload} /> : !data?.items.length ? (
        <div className="card"><EmptyState icon="users" title={t('No groups yet')} text={t('Create a group, then choose its people from the register.')} action={create} /></div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
          {data.items.map((g) => (
            <li key={g.id}>
              <Link to={`/manage/groups/${g.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-4 transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2 sm:px-5">
                <span className="min-w-0 flex-1 basis-60">
                  <span className="block font-semibold break-words text-ink-900 group-hover:text-brand-700">{g.name}</span>
                  {g.description && <span className="mt-0.5 block truncate text-sm text-slate-500">{g.description}</span>}
                </span>
                <span className="text-sm text-slate-600 tabular-nums">{t(g.people === 1 ? '{n} person' : '{n} people', { n: g.people })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GroupForm({ existing, onSaved }: { existing?: Group; onSaved: (g: Group) => void }) {
  const { t } = useT();
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const { run, pending, error, setError } = useSubmit();
  const save = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => onSaved(await api<Group>(existing ? `/manage/groups/${existing.id}` : '/manage/groups', { method: existing ? 'PATCH' : 'POST', json: { name, description } })));
  };
  return (
    <form onSubmit={save} className="card space-y-5 p-5 sm:p-6">
      <FormAlert error={error} onDismiss={() => setError(null)} />
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="g-name">{t('Group name')}</label><input id="g-name" className="input" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('e.g. Youth')} /></div>
        <div><label className="label" htmlFor="g-about">{t('Who it is for')}</label><input id="g-about" className="input" maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('e.g. Ages 13 to 30')} /></div>
      </div>
      <SubmitButton pending={pending} pendingLabel={t('Saving…')} className="btn-primary"><MIcon name="save" size={15} /> {existing ? t('Save group') : t('Create and choose people')}</SubmitButton>
    </form>
  );
}

export function GroupNew() {
  const { t } = useT();
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <PageHeader back={{ to: '/manage/groups', label: t('Groups') }} title={t('New group')} />
      <GroupForm onSaved={(g) => navigate(`/manage/groups/${g.id}`, { replace: true })} />
    </div>
  );
}

export function GroupPage() {
  const { id } = useParams();
  const { t } = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const action = useAction();
  const { data: g, error, loading, setData } = useApi<Group>(`/manage/groups/${id}`);
  const [editing, setEditing] = useState(false);
  if (loading && !g) return <FormSkeleton side={false} />;
  if (error || !g) return <ErrorState error={error} />;

  const add = (personIds: string[]) => action.run('add', async () => {
    const next = await api<Group>(`/manage/groups/${g.id}/members`, { method: 'POST', json: { personIds } });
    setData(next);
    toast.success(next.enrolled?.added
      ? t('{n} added to the group and to its classes. Told {sent} on Telegram.', { n: next.added, sent: next.enrolled.sent })
      : t('{n} added to the group', { n: next.added }));
  });
  const drop = (p: PersonRow) => action.run(p.id, async () => setData(await api<Group>(`/manage/groups/${g.id}/members/${p.id}`, { method: 'DELETE' })), t('{name} taken out of the group', { name: p.fullName }));
  async function remove() {
    if (!g || !(await confirm({ title: t('Delete this group?'), subject: g.name, message: t('The people stay in the register and in the classes they joined.'), confirmLabel: t('Delete group'), icon: 'trash', danger: true }))) return;
    void action.run('delete', async () => { await api(`/manage/groups/${g.id}`, { method: 'DELETE' }); navigate('/manage/groups', { replace: true }); }, t('Group deleted'));
  }

  return (
    <div className="space-y-6">
      <PageHeader back={{ to: '/manage/groups', label: t('Groups') }} title={g.name} description={g.description ?? undefined}
        actions={<>
          {g.canDelete && <button type="button" className="btn text-red-700 hover:bg-red-50" disabled={!!action.pending} onClick={() => void remove()}><MIcon name="trash" size={15} /> {t('Delete group')}</button>}
          {g.canEdit && !editing && <button type="button" className="btn-secondary" onClick={() => setEditing(true)}><MIcon name="settings" size={15} /> {t('Edit group')}</button>}
        </>} />
      {editing && <GroupForm existing={g} onSaved={(next) => { setData(next); setEditing(false); toast.success(t('Group saved')); }} />}
      {g.classes.length > 0 && (
        <p className="text-sm text-slate-600">{t('Invited to:')} {g.classes.map((c, i) => <span key={c.id}>{i > 0 && ', '}<Link className="link" to={`/manage/study/${c.id}`}>{c.title}</Link></span>)}. {t('People you add here join these classes too.')}</p>
      )}
      {g.canEdit && <AddPeople group={g} pending={action.pending === 'add'} onAdd={add} />}
      <Panel flush title={t(g.members.length === 1 ? '{n} person' : '{n} people', { n: g.members.length })} description={t('{n} connected to Telegram', { n: g.members.filter((p) => p.telegram).length })}>
        {g.members.length === 0 ? <EmptyState compact icon="people" title={t('Nobody in this group yet')} /> : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {g.members.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                <Avatar name={p.fullName} size="sm" />
                <span className="min-w-0 flex-1"><Link to={`/manage/people/${p.id}`} className="block truncate font-semibold text-ink-900 hover:text-brand-700">{p.fullName}</Link><Facts p={p} /></span>
                {g.canEdit && <button type="button" className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-700" disabled={!!action.pending} aria-label={t('Take {name} out of the group', { name: p.fullName })} title={t('Take {name} out of the group', { name: p.fullName })} onClick={() => void drop(p)}><MIcon name="x" size={15} /></button>}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Facts({ p }: { p: PersonRow }) {
  const { t } = useT();
  return <span className="block truncate text-xs text-slate-500">{[p.age !== null && t('{n} years', { n: p.age }), p.phone ?? t('No phone'), p.telegram ? t('Telegram ✓') : t('No Telegram')].filter(Boolean).join(' · ')}</span>;
}

/** The register with tick boxes, narrowed by name and age, so a whole group is chosen in one go. */
function AddPeople({ group, pending, onAdd }: { group: Group; pending: boolean; onAdd: (ids: string[]) => Promise<boolean> }) {
  const { t } = useT();
  const { data } = useApi<PersonRow[]>('/manage/groups/people');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const inside = useMemo(() => new Set(group.members.map((m) => m.id)), [group.members]);
  const rest = (data ?? []).filter((p) => !inside.has(p.id));
  const term = q.trim().toLowerCase();
  const digits = term.replace(/\D/g, '');
  const byAge = !!from || !!to;
  const shown = rest.filter((p) => (!term || p.fullName.toLowerCase().includes(term) || (digits.length >= 4 && (p.phone ?? '').replace(/\D/g, '').includes(digits)))
    && (!byAge || (p.age !== null && p.age >= Number(from || 0) && p.age <= Number(to || 200))));
  const picked = chosen.filter((x) => !inside.has(x));
  const all = shown.length > 0 && shown.every((p) => picked.includes(p.id));
  return (
    <Panel title={t('Add people')} action={<Link className="link text-sm" to={`/manage/people/new?group=${group.id}`}>{t('Register a new person')}</Link>}>
      <div className="flex flex-wrap items-end gap-3">
        <input className="input-search min-w-0 flex-1 basis-60" aria-label={t('Search by name or phone…')} placeholder={t('Search by name or phone…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="text-xs text-slate-500">{t('Age from')}<input type="number" min={0} max={120} className="input mt-1 !w-24" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-xs text-slate-500">{t('to')}<input type="number" min={0} max={120} className="input mt-1 !w-24" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {byAge && <p className="mt-2 text-xs text-slate-500">{t('People without a date of birth are not shown when you choose an age.')}</p>}
      {data && shown.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">{rest.length ? t('No one matches.') : t('Everyone in the register is already in this group.')}</p> : (
        <ul className="mt-4 max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          {shown.length > 1 && <li><label className="flex cursor-pointer items-center gap-3 bg-slate-50 px-4 py-2.5 text-sm font-medium"><input type="checkbox" checked={all} onChange={() => setChosen(all ? picked.filter((x) => !shown.some((p) => p.id === x)) : [...new Set([...picked, ...shown.map((p) => p.id)])])} /> {t('Choose all {n} shown', { n: shown.length })}</label></li>}
          {shown.map((p) => (
            <li key={p.id}><label className="flex cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
              <input type="checkbox" checked={picked.includes(p.id)} onChange={(e) => setChosen(e.target.checked ? [...picked, p.id] : picked.filter((x) => x !== p.id))} />
              <span className="min-w-0"><span className="block truncate text-sm font-semibold text-ink-900">{p.fullName}</span><Facts p={p} /></span>
            </label></li>
          ))}
        </ul>
      )}
      <SubmitButton type="button" className="btn-primary mt-4" disabled={!picked.length} pending={pending} pendingLabel={t('Adding…')} onClick={() => void onAdd(picked).then((ok) => ok && setChosen([]))}><MIcon name="plus" size={15} /> {t('Add {n} to the group', { n: picked.length })}</SubmitButton>
    </Panel>
  );
}
