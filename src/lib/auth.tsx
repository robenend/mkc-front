import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { markStaff } from './reach';
import { api, ApiError, clearApiCache, prefetch, readCache, writeCache } from './api';

export type Role = 'SUPER_ADMIN' | 'NATIONAL_ADMIN' | 'BRANCH_ADMIN' | 'PASTOR' | 'CONTENT_EDITOR' | 'ACCOUNTANT' | 'VIEWER';
export type Resource =
  | 'dashboard' | 'branches' | 'staff' | 'ministries' | 'sermons' | 'events' | 'news' | 'taxonomy'
  | 'campaigns' | 'donations' | 'requests' | 'media' | 'users' | 'settings' | 'audit'
  | 'people' | 'courses' | 'classes' | 'applications';
export type Action = 'read' | 'create' | 'update' | 'publish' | 'delete';

export interface Me {
  id: string;
  email: string;
  name: string;
  role: Role;
  branchIds: string[];
  branchScoped: boolean;
  permissions: Partial<Record<Resource, Action[]>>;
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super administrator',
  NATIONAL_ADMIN: 'Church administrator',
  BRANCH_ADMIN: 'Office administrator',
  PASTOR: 'Pastor',
  CONTENT_EDITOR: 'Content editor',
  ACCOUNTANT: 'Accountant',
  VIEWER: 'Viewer',
};

interface AuthState {
  me: Me | null;
  loading: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): Promise<void>;
  refresh(): Promise<void>;
  /** UI hint only — the API enforces every permission. */
  can(resource: Resource, action?: Action): boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start from the cached session so a reload shows the management area at once; it is then confirmed with the API.
  const [me, setMe] = useState<Me | null>(() => readCache<Me>('/auth/me') ?? null);
  const [loading, setLoading] = useState(() => readCache<Me>('/auth/me') === undefined);

  const refresh = useCallback(async () => {
    try {
      const fresh = await api<Me>('/auth/me');
      writeCache('/auth/me', fresh);
      setMe(fresh);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401) console.error(e);
      clearApiCache('/manage/');
      clearApiCache('/auth/');
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => { if (!loading) markStaff(!!me); }, [me, loading]);

  const value: AuthState = {
    me,
    loading,
    refresh,
    async login(email, password) {
      // The sign-in response already carries the session, so no follow-up /auth/me request is needed.
      const fresh = await api<Me>('/auth/login', { method: 'POST', json: { email, password } });
      clearApiCache('/manage/');
      writeCache('/auth/me', fresh);
      // Start the dashboard request now, while the app switches screens.
      if (fresh.permissions.dashboard?.includes('read')) prefetch('/manage/dashboard');
      setMe(fresh);
      setLoading(false);
    },
    async logout() {
      await api('/auth/logout', { method: 'POST' });
      clearApiCache('/manage/');
      clearApiCache('/auth/');
      setMe(null);
    },
    can(resource, action = 'read') {
      return !!me?.permissions[resource]?.includes(action);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
