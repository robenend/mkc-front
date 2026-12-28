import { FormEvent, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { DataTable, TableCol, useSortParam } from '../../components/DataTable';
import { Avatar, Dash, Pill, SearchBox } from './cells';
import { MIcon } from './ManageLayout';
import { Toggle } from './fields';
import { ErrorState, Pagination, usePageParam } from '../../components/ui';
import { api, Page, qs, useApi, useLastDefined } from '../../lib/api';
import { Role, ROLE_LABELS, useAuth } from '../../lib/auth';
import { formatDateTime } from '../../lib/format';
import { useT } from '../../lib/i18n';
import { PageHeader } from './kit';
import { Select } from '../../components/Select';
import { FormAlert, SubmitButton, useSubmit, useToast } from '../../components/feedback';
import { TableSkeleton } from './skeletons';

interface User {
  id: string; email: string; name: string; role: Role; active: boolean; lastLoginAt: string | null; lockedUntil: string | null;
  branches: { branch: { id: string; name: string } }[];
}

const ROLE_HELP: Record<Role, string> = {
  SUPER_ADMIN: 'Full access, including other super administrators',
  NATIONAL_ADMIN: 'All content, giving, requests, users and settings (cannot delete users)',
  BRANCH_ADMIN: 'Sermons, events, news, staff and campaigns; sees and assigns all requests — no users or settings',
  PASTOR: 'Sermons, events and news (changes wait for review); requests assigned to them; can view staff',
  CONTENT_EDITOR: 'News, sermons, ministries, media and public pages; requests assigned to them; can view staff',
  ACCOUNTANT: 'Donations and campaign reports',
  VIEWER: 'Read-only reports and content',
};

/** Branch roles only need a branch picked when the church runs several branches. */
const BRANCH_ROLES: Role[] = ['BRANCH_ADMIN', 'PASTOR'];

/** Soft pill colours per role. */
const ROLE_TONE: Record<Role, string> = {
  SUPER_ADMIN: 'bg-violet-50 text-violet-700 ring-violet-600/15', NATIONAL_ADMIN: 'bg-sky-50 text-sky-700 ring-sky-600/15', BRANCH_ADMIN: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  PASTOR: 'bg-amber-50 text-amber-800 ring-amber-600/15', CONTENT_EDITOR: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15', ACCOUNTANT: 'bg-orange-50 text-orange-700 ring-orange-600/15', VIEWER: 'bg-slate-100 text-slate-600 ring-slate-500/15',
};

export default function Users() {
  const { me, can } = useAuth();
  const { t, lang } = useT();
  const [page, setPage] = usePageParam();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const { sorting, setSorting, query: sortQuery } = useSortParam();
  const { data: fresh, error, loading, refreshing, reload } = useApi<Page<User>>(`/manage/users${qs({ q, page, pageSize: 20, ...sortQuery })}`);
  const data = useLastDefined(fresh);
  const { data: branches } = useApi<Page<{ id: string; name: string }>>('/manage/branches?pageSize=200');
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const multiBranch = (branches?.items.length ?? 0) > 1;
  const canEdit = (u: User) => can('users', 'update') && (u.role !== 'SUPER_ADMIN' || me?.role === 'SUPER_ADMIN');

  const columns = useMemo<TableCol<User>[]>(() => [
    {
      id: 'name', header: t('Name'),
      cell: ({ row: { original: u } }) => (
        <div className="flex min-w-56 items-center gap-3">
          <Avatar name={u.name} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink-900">{u.name}{u.id === me?.id && <span className="ml-2 text-xs font-medium text-slate-400">{t('(you)')}</span>}</p>
            <p className="truncate text-xs text-slate-500">{u.email}</p>
          </div>
        </div>
      ),
      enableHiding: false,
    },
    { id: 'role', header: t('Role'), cell: ({ row: { original: u } }) => <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${ROLE_TONE[u.role]}`}>{t(ROLE_LABELS[u.role])}</span> },
    ...(multiBranch ? [{
      id: 'branches', header: t('Branches'), enableSorting: false,
      cell: ({ row: { original: u } }) => (BRANCH_ROLES.includes(u.role) ? u.branches.map((b) => b.branch.name).join(', ') || t('All') : <Dash />),
    } satisfies TableCol<User>] : []),
    {
      id: 'active', header: t('Status'),
      cell: ({ row: { original: u } }) => (!u.active ? <Pill tone="slate">{t('Disabled')}</Pill>
        : u.lockedUntil && new Date(u.lockedUntil) > new Date() ? <Pill tone="red">{t('Locked')}</Pill> : <Pill tone="green">{t('Active')}</Pill>),
    },
    {
      id: 'lastLoginAt', header: t('Last sign-in'), meta: { className: 'whitespace-nowrap text-slate-500' },
      cell: ({ row: { original: u } }) => (u.lastLoginAt ? formatDateTime(u.lastLoginAt) : <span className="text-slate-400">{t('Never')}</span>),
    },
    {
      id: 'actions', header: () => <span className="sr-only">{t('Actions')}</span>, enableSorting: false, enableHiding: false, meta: { className: 'w-px text-right' },
      cell: ({ row: { original: u } }) => canEdit(u) && (
        <button type="button" aria-label={t('Edit {name}', { name: u.name })} title={t('Edit')}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-brand-700/30 focus-visible:outline-none"
          onClick={() => { setEditing(u); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><MIcon name="settings" size={16} /></button>
      ),
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [multiBranch, me?.id, me?.role, t, lang]);

  return (
    <div className="space-y-6">
      <PageHeader title={t('Users')} description={t('People who can sign in to manage the website.')}
        actions={can('users', 'create') && !editing && <button className="btn-primary" onClick={() => setEditing('new')}><MIcon name="userPlus" size={16} /> {t('Add user')}</button>} />
      {editing && <UserForm key={editing === 'new' ? 'new' : editing.id} user={editing === 'new' ? null : editing} branches={multiBranch ? branches?.items ?? [] : []}
        allowSuper={me?.role === 'SUPER_ADMIN'} onDone={() => { setEditing(null); void reload(); }} onCancel={() => setEditing(null)} />}
      {loading && !data && <TableSkeleton columns={4} mark="avatar" search />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <DataTable
          label={t('Users')}
          data={data.items}
          columns={columns}
          getRowId={(u) => u.id}
          serverSort={{ sorting, setSorting }}
          refreshing={refreshing || loading}
          storageKey="manage-users"
          toolbar={<SearchBox value={q} placeholder={t('Search by name or email…')} label={t('Search users')}
            onChange={(v) => { const n = new URLSearchParams(params); v ? n.set('q', v) : n.delete('q'); n.delete('page'); setParams(n, { replace: true }); }} />}
          empty={q ? t('No users match your search.') : t('No users yet.')}
          footer={data.total > data.pageSize ? <Pagination compact page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} label={t('users')} /> : undefined}
        />
      )}
    </div>
  );
}

function UserForm({ user, branches, allowSuper, onDone, onCancel }: { user: User | null; branches: { id: string; name: string }[]; allowSuper: boolean; onDone: () => void; onCancel: () => void }) {
  const { me } = useAuth();
  const { t } = useT();
  const [role, setRole] = useState<Role>(user?.role ?? 'VIEWER');
  const [branchIds, setBranchIds] = useState<string[]>(user?.branches.map((b) => b.branch.id) ?? []);
  const [active, setActive] = useState(user?.active ?? true);
  const { run, pending, error, setError } = useSubmit();
  const toast = useToast();
  // Only shown when the church has several branches; otherwise these roles work church-wide.
  const scoped = BRANCH_ROLES.includes(role) && branches.length > 0;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get('password') ?? '');
    const body: Record<string, unknown> = { name: f.get('name'), role, branchIds: scoped ? branchIds : [] };
    if (!user) { body.email = f.get('email'); body.password = password; }
    else { body.active = active; if (password) body.password = password; }
    const ok = await run(() => api(`/manage/users${user ? `/${user.id}` : ''}`, { method: user ? 'PATCH' : 'POST', json: body }));
    if (ok) {
      toast.success(user ? t('Saved changes to {name}', { name: String(body.name) }) : t('User {name} created', { name: String(body.name) }));
      onDone();
    }
  }

  return (
    <form onSubmit={onSubmit} className="card overflow-hidden" aria-busy={pending}>
      <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
        <h2 className="font-display text-base font-semibold text-ink-900">{user ? t('Edit {name}', { name: user.name }) : t('Add a user')}</h2>
        <p className="mt-0.5 text-sm text-slate-500">{user ? t('Change their role or access, or reset their password.') : t('They sign in with this email and the temporary password you set.')}</p>
      </div>
      <fieldset disabled={pending} className="grid min-w-0 gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <FormAlert error={error} onDismiss={() => setError(null)} className="sm:col-span-2" />
        <div>
          <label className="label" htmlFor="u-name">{t('Full name')}</label>
          <input id="u-name" name="name" required maxLength={120} autoComplete="off" defaultValue={user?.name} placeholder={t('e.g. Abebe Kebede')} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="u-email">{t('Email')}</label>
          <input id="u-email" name="email" type="email" required={!user} disabled={!!user} autoComplete="off" defaultValue={user?.email} placeholder="name@example.org" className="input disabled:bg-slate-50 disabled:text-slate-500" />
          {user && <p className="mt-1 text-xs text-slate-500">{t('The sign-in email can’t be changed.')}</p>}
        </div>
        <div>
          <label className="label" htmlFor="u-role">{t('Role')}</label>
          <Select id="u-role" value={role} disabled={user?.id === me?.id} onChange={(v) => setRole(v as Role)}
            options={(Object.keys(ROLE_LABELS) as Role[]).filter((r) => allowSuper || r !== 'SUPER_ADMIN').map((r) => ({ value: r, label: t(ROLE_LABELS[r]), hint: t(ROLE_HELP[r]) }))} />
          <p className="mt-1 text-xs text-slate-500">{user?.id === me?.id ? t('You can’t change your own role.') : t(ROLE_HELP[role])}</p>
        </div>
        <div>
          <label className="label" htmlFor="u-password">{user ? t('Reset password') : t('Temporary password')}</label>
          <input id="u-password" name="password" type="password" autoComplete="new-password" minLength={12} required={!user}
            placeholder={user ? t('Leave blank to keep the current password') : t('At least 12 characters')} className="input" />
          <p className="mt-1 text-xs text-slate-500">{t('At least 12 characters with letters and numbers. Share it privately and ask them to change it after signing in.')}</p>
        </div>
        {scoped && (
          <fieldset className="sm:col-span-2">
            <legend className="label">{t('Branches this user manages')}</legend>
            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-3">
              {branches.map((b) => (
                <label key={b.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={branchIds.includes(b.id)} onChange={(e) => setBranchIds(e.target.checked ? [...branchIds, b.id] : branchIds.filter((x) => x !== b.id))} />
                  {b.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {user && user.id !== me?.id && (
          <div className="sm:col-span-2">
            <Toggle id="u-active" checked={active} onChange={setActive} label={t('Account active')} description={t('Turn off to block sign-in without deleting the account.')} />
          </div>
        )}
      </fieldset>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-5 py-4 sm:px-6">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={pending}>{t('Cancel')}</button>
        <SubmitButton pending={pending} pendingLabel={user ? t('Saving…') : t('Creating…')}>{user ? t('Save changes') : t('Create user')}</SubmitButton>
      </div>
    </form>
  );
}
