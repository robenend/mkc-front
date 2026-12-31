import { PoweredBy } from '../../components/PoweredBy';
import { createContext, FormEvent, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Seo } from '../../components/Seo';
import { churchLocal, ethiopianDate } from '../../lib/churchTime';
import { ShellSkeleton } from './ShellSkeleton';
import { FormAlert, SubmitButton, useSubmit } from '../../components/feedback';
import { api, prefetch } from '../../lib/api';
import { AuthProvider, Resource, ROLE_LABELS, useAuth } from '../../lib/auth';
import { DEFAULT_LOGO, DEFAULT_LOGO_LIGHT, useLanguages, useSite } from '../../lib/site';
import { Lang, LANGUAGES, useT } from '../../lib/i18n';
import { Select } from '../../components/Select';
import { Aurora, GradientTitle, GridLines } from '../../components/modern';
import { NotificationBell, NotificationsProvider, useNotifications } from './Notifications';
import { clearUploads, uploadsRunning } from '../../lib/uploads';
import { ConfirmProvider, useConfirm } from './confirm';
import { UploadTray } from './UploadTray';
import { isRecordPage } from './skeletons';

/** Line icons for the management navigation (24px grid, stroke). */
const ICON_PATHS: Record<string, ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  sermons: <><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" /></>,
  events: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  news: <><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" /><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z" /></>,
  ministries: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  staff: <><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></>,
  taxonomy: <><path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" /><circle cx="7.5" cy="7.5" r="1.5" /></>,
  media: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></>,
  donations: <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" />,
  campaigns: <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />,
  people: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></>,
  classes: <><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></>,
  courses: <><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" /></>,
  applications: <><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /><path d="m9 14 2 2 4-4" /></>,
  requests: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></>,
  branches: <><path d="M3 21h18M5 21V7l7-4 7 4v14" /><path d="M9 21v-6h6v6M10 10h4" /></>,
  settings: <><path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>,
  audit: <><path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></>,
  external: <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />,
  logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  plus: <path d="M12 5v14M5 12h14" />,
  upload: <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  arrow: <path d="M5 12h14M12 5l7 7-7 7" />,
  alert: <><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></>,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  check: <path d="M20 6 9 17l-5-5" />,
  left: <path d="m15 18-6-6 6-6" />,
  right: <path d="m9 18 6-6-6-6" />,
  download: <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />,
  copy: <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  trash: <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  file: <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></>,
  music: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></>,
  video: <><path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11" /><rect x="2" y="6" width="14" height="12" rx="2" /></>,
  zoomIn: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3M11 8v6M8 11h6" /></>,
  zoomOut: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3M8 11h6" /></>,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 0 0-16 0" /></>,
  userPlus: <><circle cx="9" cy="8" r="4" /><path d="M17 21a8 8 0 0 0-16 0M19 8v6M22 11h-6" /></>,
  globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10Z" /></>,
  link: <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />,
  star: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z" />,
  save: <><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><path d="M17 21v-8H7v8M7 3v5h8" /></>,
  send: <path d="m22 2-7 20-4-9-9-4ZM22 2 11 13" />,
  refresh: <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5" />,
  info: <><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></>,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
  inbox: <><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>,
  reply: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>,
  phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />,
};

export function MIcon({ name, size = 18, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden>
      {ICON_PATHS[name]}
    </svg>
  );
}

const GROUPS: { title?: string; items: { to: string; label: string; resource: Resource; icon: string }[] }[] = [
  {
    items: [
      { to: '/manage/dashboard', label: 'Dashboard', resource: 'dashboard', icon: 'dashboard' },
      { to: '/manage/approvals', label: 'Approvals', resource: 'dashboard', icon: 'inbox' },
      { to: '/manage/reach', label: 'Reach', resource: 'dashboard', icon: 'eye' },
    ],
  },
  {
    title: 'Content',
    items: [
      { to: '/manage/sermons', label: 'Sermons', resource: 'sermons', icon: 'sermons' },
      { to: '/manage/events', label: 'Events', resource: 'events', icon: 'events' },
      { to: '/manage/news', label: 'News', resource: 'news', icon: 'news' },
      { to: '/manage/ministries', label: 'Ministries', resource: 'ministries', icon: 'ministries' },
      { to: '/manage/staff', label: 'Leadership & staff', resource: 'staff', icon: 'staff' },
      { to: '/manage/taxonomy', label: 'Speakers & categories', resource: 'taxonomy', icon: 'taxonomy' },
      { to: '/manage/media', label: 'Media library', resource: 'media', icon: 'media' },
    ],
  },
  {
    title: 'People & discipleship',
    items: [
      { to: '/manage/people', label: 'People', resource: 'people', icon: 'people' },
      { to: '/manage/groups', label: 'Groups', resource: 'people', icon: 'users' },
      { to: '/manage/classes', label: 'Classes', resource: 'classes', icon: 'classes' },
      { to: '/manage/study', label: 'Self-paced classes', resource: 'classes', icon: 'phone' },
      { to: '/manage/courses', label: 'Courses', resource: 'courses', icon: 'courses' },
      { to: '/manage/applications', label: 'Applications', resource: 'applications', icon: 'applications' },
    ],
  },
  {
    title: 'Giving & care',
    items: [
      { to: '/manage/requests', label: 'Requests', resource: 'requests', icon: 'requests' },
      { to: '/manage/donations', label: 'Donations', resource: 'donations', icon: 'donations' },
      { to: '/manage/campaigns', label: 'Campaigns', resource: 'campaigns', icon: 'campaigns' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { to: '/manage/users', label: 'Users', resource: 'users', icon: 'users' },
      { to: '/manage/settings', label: 'Settings', resource: 'settings', icon: 'settings' },
      { to: '/manage/audit', label: 'Security & audit', resource: 'audit', icon: 'audit' },
    ],
  },
];

const REVIEWABLE: Resource[] = ['sermons', 'events', 'news', 'ministries', 'campaigns'];

/** The data a management page loads first (the same address the page requests), for prefetching on hover. */
function manageData(to: string): string | null {
  const special: Record<string, string | null> = {
    '/manage/dashboard': '/manage/dashboard',
    '/manage/approvals': '/manage/approvals',
    '/manage/users': '/manage/users?page=1&pageSize=20',
    '/manage/requests': '/manage/requests?page=1',
    '/manage/classes': '/manage/classes?status=CURRENT',
    '/manage/study': '/manage/study',
    '/manage/groups': '/manage/groups',
    '/manage/reach': '/manage/reach?days=30',
    '/manage/applications': '/manage/applications?status=OPEN&page=1',
    '/manage/donations': '/manage/donations?page=1',
    '/manage/media': '/manage/media?page=1',
    '/manage/settings': '/manage/settings',
    '/manage/taxonomy': null,
    '/manage/audit': null,
  };
  return to in special ? special[to] : `${to}?page=1`;
}

export function initials(name?: string | null) {
  // Only words that start with a letter, so "Pastor (sample)" gives "P" rather than "P(".
  return (name ?? '').split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((p) => [...p][0]!.toUpperCase()).join('') || '?';
}


/** Things the user can create, for the "New" menu and the command palette. */
function useCreateActions() {
  const { can } = useAuth();
  return [
    can('sermons', 'create') && { to: '/manage/sermons/new', label: 'Sermon', command: 'New sermon', icon: 'sermons' },
    can('events', 'create') && { to: '/manage/events/new', label: 'Event', command: 'New event', icon: 'events' },
    can('news', 'create') && { to: '/manage/news/new', label: 'News article', command: 'New news article', icon: 'news' },
    can('people', 'create') && { to: '/manage/people/new', label: 'Person', command: 'Register a person', icon: 'userPlus' },
    can('classes', 'create') && { to: '/manage/classes/new', label: 'Class', command: 'New class', icon: 'classes' },
    can('classes', 'create') && { to: '/manage/study/new', label: 'Self-paced class', command: 'New self-paced class', icon: 'phone' },
    can('campaigns', 'create') && { to: '/manage/campaigns/new', label: 'Campaign', command: 'New campaign', icon: 'campaigns' },
    can('media', 'create') && { to: '/manage/media', label: 'Upload media', command: 'Upload media', icon: 'upload' },
  ].filter(Boolean) as { to: string; label: string; command: string; icon: string }[];
}

/** Navigation groups the signed-in user may see. */
function useVisibleGroups() {
  const { can } = useAuth();
  return GROUPS.map((g) => ({
    ...g,
    // Approvals only matter to people who write or publish reviewable content.
    items: g.items.filter((n) => (n.to === '/manage/approvals' ? REVIEWABLE.some((r) => can(r, 'create') || can(r, 'publish')) : can(n.resource))),
  })).filter((g) => g.items.length > 0);
}

function Sidebar({ onNavigate, onSearch }: { onNavigate: () => void; onSearch: () => void }) {
  const { me, logout } = useAuth();
  const { t } = useT();
  const { settings } = useSite();
  const confirm = useConfirm();
  async function signOut() {
    if (uploadsRunning() && !(await confirm({
      title: t('Sign out and stop the upload?'),
      message: t('Files that haven’t finished uploading will be lost.'),
      confirmLabel: t('Sign out'),
      icon: 'logout',
      danger: true,
    }))) return;
    clearUploads();
    await logout();
  }
  const logo = settings?.theme.logoLightUrl || DEFAULT_LOGO_LIGHT;
  const { summary } = useNotifications();
  const pending = summary?.canReview ? summary.pendingReview : 0;
  const groups = useVisibleGroups();
  return (
    <div className="flex h-full flex-col bg-ink-900 text-white/70">
      <div className="px-5 pt-6 pb-5">
        <div className="flex items-center gap-2">
          <Link to="/manage/dashboard" onClick={onNavigate} className="block min-w-0 flex-1" title={t('Dashboard')}>
            <img src={logo} alt={settings?.organization.name || t('Home')} className="h-11 w-auto max-w-full" />
          </Link>
        </div>
        <p className="mt-3 font-display text-[0.6875rem] font-semibold tracking-[0.2em] text-white/40 uppercase">{t('Management')}</p>
      </div>

      <div className="px-3 pb-5">
        <button type="button" onClick={onSearch} aria-label={t('Search or jump to')} title={`${t('Search or jump to')} (Ctrl K)`}
          className={`flex w-full items-center gap-3 rounded-xl bg-white/[0.06] text-sm text-white/50 transition hover:bg-white/10 hover:text-white px-3 py-2`}>
          <MIcon name="search" size={16} />
          <span className="flex-1 truncate text-left">{t('Search or jump to…')}</span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold text-white/55">Ctrl K</kbd>
        </button>
      </div>

      <nav aria-label={t('Management')} className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3 pt-1 pb-8">
        {groups.map((g, i) => (
          <div key={i}>
            {g.title && <p className="mb-2 px-3 font-display text-[0.6875rem] font-semibold tracking-[0.14em] text-white/35 uppercase">{t(g.title)}</p>}
            <ul className="space-y-0.5">
              {g.items.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    onClick={onNavigate}
                    onMouseEnter={() => prefetch(manageData(n.to))}
                    onFocus={() => prefetch(manageData(n.to))}
                                        className={({ isActive }) =>
                      `relative flex items-center gap-3 rounded-xl text-sm font-medium transition-colors px-3 py-[0.4375rem] ${
                        isActive ? 'bg-brand-700 text-white shadow-lg shadow-brand-900/30' : 'hover:bg-white/[0.06] hover:text-white'
                      }`
                    }
                  >
                    <MIcon name={n.icon} />
                    <span className="flex-1 truncate">{t(n.label)}</span>
                    {n.to === '/manage/approvals' && pending > 0 && (
                      <span className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[0.6875rem] font-bold text-ink-950`}
                        aria-label={t('{n} waiting', { n: pending })}>
                        {pending > 99 ? '99+' : pending}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2 p-2">
          <Link to="/manage/account" onClick={onNavigate} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg hover:text-white" title={t('Your account')}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-brand-800 font-display text-xs font-semibold text-white">
              {initials(me?.name)}
            </span>
            {(
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white">{me?.name}</span>
                <span className="block truncate text-xs">{me && t(ROLE_LABELS[me.role])}</span>
              </span>
            )}
          </Link>
          <button onClick={() => void signOut()} className="rounded-lg p-2 hover:bg-white/10 hover:text-white" title={t('Sign out')} aria-label={t('Sign out')}>
            <MIcon name="logout" />
          </button>
        </div>
        {(
          <div className="mt-1 flex justify-center border-t border-white/[0.06] pt-2.5 pb-0.5">
            <PoweredBy />
          </div>
        )}
      </div>
    </div>
  );
}

/** Interface language for the signed-in person (shared with the public website). */
function LanguageMenu() {
  const { t, lang, setLang } = useT();
  const languages = useLanguages();
  if (languages.length < 2) return null;
  return (
    <Select
      variant="pill"
      className="[&>button]:!h-9 [&>button]:!rounded-lg [&>button]:!border-transparent [&>button]:!bg-transparent [&>button]:!font-sans [&>button]:hover:!bg-slate-100"
      align="end"
      aria-label={t('Language')}
      value={lang}
      onChange={(v) => setLang(v as Lang)}
      icon={<MIcon name="globe" size={15} />}
      display={(o) => LANGUAGES.find((l) => l.code === o?.value)?.short}
      options={languages.map((l) => ({ value: l.code, label: l.name, hint: l.hint, lang: l.code }))}
    />
  );
}

function currentCrumb(pathname: string, canEdit: (r: Resource) => boolean = () => true): { group?: string; label: string; icon?: string; to?: string; sub: boolean; action?: string } {
  for (const g of GROUPS) for (const n of g.items) if (pathname.startsWith(n.to)) return { group: g.title, label: n.label, icon: n.icon, to: n.to, sub: pathname.length > n.to.length + 1, action: pathname.endsWith('/new') ? 'New' : n.to === '/manage/requests' || n.to === '/manage/applications' || n.to === '/manage/classes' || n.to === '/manage/study' ? 'Details' : canEdit(n.resource) ? 'Edit' : 'View' };
  if (pathname.startsWith('/manage/account')) return { label: 'Your account', icon: 'user', sub: false };
  return { label: 'Management', sub: false };
}

/** The current record's name, set by the page (PageHeader / edit forms) so the top bar can show it. */
const PageTitleContext = createContext<(title: string | undefined) => void>(() => {});

/** Shows `title` in the top bar breadcrumb while the calling page is open. */
export function usePageTitle(title: string | undefined) {
  const set = useContext(PageTitleContext);
  useEffect(() => {
    set(title);
    return () => set(undefined);
  }, [set, title]);
}

/**
 * Back arrow shown beside the title of every inner page. Goes back in history when the person came from
 * inside the app (so list filters and scroll are kept), otherwise up to the list.
 */
export function BackButton({ to, label }: { to: string; label: string }) {
  const { t } = useT();
  const navigate = useNavigate();
  const text = t('Back to {page}', { page: label });
  return (
    <button type="button" title={text} aria-label={text}
      onClick={() => ((((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) ? navigate(-1) : navigate(to))}
      className="group flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-ink-900 focus-visible:ring-4 focus-visible:ring-brand-700/15 focus-visible:outline-none">
      <MIcon name="left" size={18} className="transition group-hover:-translate-x-0.5" />
    </button>
  );
}

/** Where you are: the area's icon, then section / list / record. */
function Breadcrumb({ group, label, icon, to, sub, action, title }: ReturnType<typeof currentCrumb> & { title?: string }) {
  const { t } = useT();
  const here = title || (action && t(action));
  const slash = <li aria-hidden className="shrink-0 text-slate-400/70">/</li>;
  return (
    <nav aria-label={t('Breadcrumb')} className="flex min-w-0 flex-1 items-center gap-3 text-sm">
      {icon && <span aria-hidden className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 sm:flex"><MIcon name={icon} size={17} /></span>}
      <ol className="flex min-w-0 items-center gap-2">
        {group && <><li className="hidden shrink-0 text-slate-500 md:block">{t(group)}</li><li aria-hidden className="hidden shrink-0 text-slate-400/70 md:block">/</li></>}
        {sub && to ? (
          <>
            <li className="shrink-0"><Link to={to} className="text-slate-500 transition hover:text-ink-900">{t(label)}</Link></li>
            {slash}
            <li className="min-w-0 truncate font-medium text-ink-900" aria-current="page">{here}</li>
          </>
        ) : (
          <li className="truncate font-medium text-ink-900" aria-current="page">{t(label)}</li>
        )}
      </ol>
    </nav>
  );
}

/** Today in both calendars, in church time. */
function TodayLabel() {
  const { lang, locale } = useT();
  const now = new Date();
  return (
    <p className="mr-2 hidden h-9 items-center gap-2.5 rounded-xl bg-slate-100 px-3 text-[0.8125rem] whitespace-nowrap text-slate-600 tabular-nums xl:flex">
      <MIcon name="events" size={15} className="text-slate-400" />
      <span className="font-medium text-ink-900">{churchLocal(now).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
      <span aria-hidden className="h-3 w-px bg-slate-300" />
      <span>{ethiopianDate(now, lang)}</span>
    </p>
  );
}

const TOOL = 'flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-ink-900';

/** "New" button with a menu of everything the user may create. */
function CreateMenu() {
  const { t } = useT();
  const actions = useCreateActions();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  if (actions.length === 0) return null;
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink-900 px-2.5 text-sm font-semibold text-white transition hover:bg-ink-800 sm:px-3.5" aria-label={t('Create new')}>
        <MIcon name="plus" size={16} /><span className="hidden sm:inline">{t('New')}</span>
      </button>
      {open && (
        <div role="menu" className="menu-pop absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl bg-white p-1.5 shadow-xl shadow-ink-900/10 ring-1 ring-slate-200">
          <p className="px-3 pt-2 pb-1 text-[0.6875rem] font-semibold text-slate-400">{t('Create')}</p>
          {actions.map((a) => (
            <Link key={a.to} to={a.to} role="menuitem" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-900 hover:bg-slate-50">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-600"><MIcon name={a.icon} size={15} /></span>
              {t(a.label)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

interface PaletteItem { id: string; label: string; hint?: string; icon: string; to: string; section: string }

/** Ctrl/⌘ K: jump to any page, start something new, or find a person. */
function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { can } = useAuth();
  const { t } = useT();
  const groups = useVisibleGroups();
  const actions = useCreateActions();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [people, setPeople] = useState<PaletteItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setActive(0);
    setPeople([]);
    const t = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(t);
  }, [open]);

  // People search (only for those who may see the register).
  useEffect(() => {
    const term = q.trim();
    if (!open || term.length < 2 || !can('people')) { setPeople([]); return; }
    let live = true;
    const timer = setTimeout(() => {
      api<{ id: string; fullName: string; phone: string | null }[]>(`/manage/people/lookup?q=${encodeURIComponent(term)}`)
        .then((rows) => live && setPeople(rows.slice(0, 5).map((p) => ({ id: `p-${p.id}`, label: p.fullName, hint: p.phone ?? undefined, icon: 'user', to: `/manage/people/${p.id}`, section: t('People') }))))
        .catch(() => live && setPeople([]));
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [q, open, can, t]);

  const term = q.trim().toLowerCase();
  const pages: PaletteItem[] = [
    ...groups.flatMap((g) => g.items.map((n) => ({ id: n.to, label: t(n.label), hint: g.title && t(g.title), icon: n.icon, to: n.to, section: t('Go to') }))),
    { id: 'account', label: t('Your account'), hint: t('Password, language, Telegram'), icon: 'user', to: '/manage/account', section: t('Go to') },
  ];
  const creates: PaletteItem[] = actions.map((a) => ({ id: `new-${a.to}`, label: t(a.command), icon: a.icon, to: a.to, section: t('Create') }));
  const match = (i: PaletteItem) => !term || i.label.toLowerCase().includes(term) || (i.hint ?? '').toLowerCase().includes(term);
  const items = [...pages.filter(match), ...creates.filter(match), ...people];
  const safeActive = Math.min(active, Math.max(0, items.length - 1));

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${safeActive}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [safeActive]);

  if (!open) return null;
  const go = (i: PaletteItem | undefined) => { if (!i) return; onClose(); navigate(i.to); };
  let lastSection = '';
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label={t('Search or jump to')}>
      <button className="absolute inset-0 bg-ink-950/40 backdrop-blur-[2px]" aria-label={t('Close')} onClick={onClose} />
      <div className="menu-pop relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl shadow-ink-950/25 ring-1 ring-slate-200">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5">
          <MIcon name="search" size={18} className="text-slate-400" />
          <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              else if (e.key === 'Enter') { e.preventDefault(); go(items[safeActive]); }
              else if (e.key === 'Escape') onClose();
            }}
            className="h-14 flex-1 bg-transparent text-base text-ink-900 outline-none placeholder:text-slate-400"
            placeholder={can('people') ? t('Jump to a page, create something, or find a person…') : t('Jump to a page or create something…')}
            aria-label={t('Search')} aria-activedescendant={items[safeActive] ? `cmd-${safeActive}` : undefined} />
          <kbd className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.625rem] font-semibold text-slate-500">Esc</kbd>
        </div>
        <ul ref={listRef} className="max-h-[55vh] overflow-y-auto p-2" role="listbox">
          {items.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-500">{t('Nothing matches “{q}”.', { q })}</li>}
          {items.map((i, idx) => {
            const header = i.section !== lastSection ? (lastSection = i.section) : null;
            return (
              <li key={i.id} role="presentation">
                {header && <p className="px-3 pt-3 pb-1 text-[0.6875rem] font-semibold text-slate-400">{header}</p>}
                <button id={`cmd-${idx}`} data-idx={idx} role="option" aria-selected={idx === safeActive} type="button"
                  onMouseMove={() => setActive(idx)} onClick={() => go(i)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${idx === safeActive ? 'bg-slate-100 text-ink-900' : 'text-ink-900'}`}>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${idx === safeActive ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600'}`}><MIcon name={i.icon} size={15} /></span>
                  <span className="min-w-0 flex-1 truncate font-medium">{i.label}</span>
                  {i.hint && <span className="truncate text-xs text-slate-400">{i.hint}</span>}
                  {idx === safeActive && <MIcon name="arrow" size={14} className="text-slate-400" />}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-4 border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[0.6875rem] text-slate-500">
          <span><kbd className="font-semibold">↑ ↓</kbd> {t('to move')}</span><span><kbd className="font-semibold">Enter</kbd> {t('to open')}</span>
        </div>
      </div>
    </div>
  );
}

function Shell() {
  const { me, loading, can } = useAuth();
  const { t, lang } = useT();
  const [pageTitle, setPageTitle] = useState<string | undefined>();
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
    setPalette(false);
  }, [location.pathname]);
  // Lock page scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((v) => !v); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const recordPage = isRecordPage(location.pathname);
  if (loading) return <ShellSkeleton />;
  if (!me) return <Navigate to="/manage/login" replace state={{ from: location.pathname }} />;
  return (
    <div className="manage-ui min-h-screen">
      <Seo title={t('Manage')} noindex />
      <a href="#manage-main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">{t('Skip to content')}</a>

      <aside className="fixed inset-y-3 left-3 z-40 hidden w-[17rem] overflow-hidden rounded-2xl shadow-xl shadow-ink-900/20 lg:block">
        <Sidebar onNavigate={() => {}} onSearch={() => setPalette(true)} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('Management menu')}>
          <button className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" aria-label={t('Close menu')} onClick={() => setOpen(false)} />
          <aside className="drawer-in absolute inset-y-0 left-0 w-76 max-w-[86vw] overflow-hidden rounded-r-2xl shadow-2xl">
            <Sidebar onNavigate={() => setOpen(false)} onSearch={() => { setOpen(false); setPalette(true); }} />
          </aside>
        </div>
      )}

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <UploadTray />

      <div className="workspace lg:pr-3 lg:pl-[18.5rem]">
        {/* The top bar is a card level with the sidebar (5rem tall with its margins). Search lives in the sidebar on large screens. */}
        <header className="top-bar sticky top-0 z-30 bg-[var(--canvas)] p-3 lg:-mx-1 lg:px-1">
          <div className="flex h-14 items-center gap-1 rounded-2xl bg-white px-2.5 shadow-[0_1px_3px_rgba(0,21,47,0.06)] ring-1 ring-slate-900/[0.05]">
            <button className="rounded-lg p-2 text-ink-900 hover:bg-slate-100 lg:hidden" aria-label={t('Open menu')} aria-expanded={open} onClick={() => setOpen(true)}>
              <MIcon name="menu" size={22} />
            </button>
            <Breadcrumb {...currentCrumb(location.pathname, (r) => can(r, 'update'))} title={pageTitle} />
            <TodayLabel />
            <button type="button" onClick={() => setPalette(true)} className={`${TOOL} lg:hidden`} aria-label={t('Search or jump to')}>
              <MIcon name="search" size={18} />
            </button>
            <div className="hidden sm:block"><LanguageMenu /></div>
            <Link to="/" className={`${TOOL} !hidden sm:!flex`} target="_blank" rel="noreferrer" title={t('View the website')} aria-label={t('View the website')}>
              <MIcon name="external" size={17} />
            </Link>
            <NotificationBell />
            <span aria-hidden className="mx-1.5 hidden h-6 w-px bg-slate-200 sm:block" />
            <span className="max-sm:ml-1"><CreateMenu /></span>
          </div>
        </header>
        <main id="manage-main" lang={lang} className="flex min-h-[calc(100vh-5.75rem)] min-w-0 flex-col rounded-t-2xl bg-white shadow-[0_1px_3px_rgba(0,21,47,0.06)] ring-1 ring-slate-900/[0.05] lg:mb-3 lg:rounded-2xl">
          <div key={location.pathname.split('/').slice(0, 3).join('/')} className={`page-in w-full min-w-0 ${recordPage ? 'one-card' : 'mx-auto max-w-[1680px] px-4 py-6 sm:px-8 sm:py-8 xl:px-10'}`}>
            <PageTitleContext.Provider value={setPageTitle}>
              <Outlet />
            </PageTitleContext.Provider>
          </div>
        </main>
      </div>
    </div>
  );
}

export function ManageRoot() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

export function ManageShell() {
  return (
    <NotificationsProvider>
      <ConfirmProvider>
        <Shell />
      </ConfirmProvider>
    </NotificationsProvider>
  );
}

const LOGIN_FEATURES = [
  { icon: 'sermons', title: 'Publish content', text: 'Sermons, events, news and ministries.' },
  { icon: 'requests', title: 'Care for people', text: 'Prayer requests, messages and volunteers.' },
  { icon: 'donations', title: 'Steward giving', text: 'Campaigns, gifts and receipts.' },
];

export function LoginPage() {
  const { me, login } = useAuth();
  const { t } = useT();
  const { settings } = useSite();
  const location = useLocation();
  const { run, pending: busy, error, setError } = useSubmit();
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  if (me) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/manage/dashboard'} replace />;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await run(() => login(String(form.get('email')), String(form.get('password'))));
  }

  const org = settings?.organization;
  const verse = settings?.homepage.heroVerse;
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Seo title={t('Sign in')} noindex />

      {/* Brand panel */}
      <div className="relative isolate hidden w-[55%] shrink-0 overflow-hidden bg-ink-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Aurora />
        <GridLines />
        <Link to="/" className="relative self-start" aria-label={t('Back to website')}>
          <img src={settings?.theme.logoLightUrl || DEFAULT_LOGO_LIGHT} alt={org?.name ?? ''} className="h-12 w-auto" />
        </Link>
        <div className="relative max-w-lg">
          <p className="inline-flex items-center gap-2.5 font-display text-xs font-semibold tracking-[0.2em] text-gold-400 uppercase">
            <span className="h-px w-8 bg-gold-400/60" aria-hidden />{t('Staff area')}
          </p>
          <h2 className="mt-5 font-display text-4xl leading-[1.08] font-semibold tracking-[-0.03em] xl:text-5xl">
            <GradientTitle text={org?.name || t('Church management')} />
          </h2>
          <ul className="mt-10 space-y-1">
            {LOGIN_FEATURES.map((f) => (
              <li key={f.title} className="flex items-center gap-4 rounded-2xl px-1 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-400 ring-1 ring-white/10"><MIcon name={f.icon} size={17} /></span>
                <span>
                  <span className="block font-display text-sm font-semibold">{t(f.title)}</span>
                  <span className="block text-sm text-white/55">{t(f.text)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative space-y-5">
          {verse ? (
            <figure className="max-w-md border-l-2 border-gold-400/60 pl-4">
              <blockquote className="text-sm leading-relaxed text-white/70">“{verse}”</blockquote>
              {settings?.homepage.heroVerseRef && <figcaption className="mt-1 text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">{settings.homepage.heroVerseRef}</figcaption>}
            </figure>
          ) : <span />}
          <p className="flex items-center gap-2 text-xs text-white/45"><MIcon name="audit" size={14} /> {t('Every sign-in is recorded')}</p>
        </div>
      </div>

      {/* Form */}
      <div className="flex min-w-0 flex-1 flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:invisible"><img src={settings?.theme.logoUrl || DEFAULT_LOGO} alt={org?.name ?? t('Home')} className="h-11 w-auto" /></Link>
          <div className="flex items-center gap-2">
          <LanguageMenu />
          <Link to="/" className="group inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-ink-900">
            <MIcon name="left" size={15} className="transition group-hover:-translate-x-0.5" /> <span className="hidden sm:inline">{t('Back to website')}</span>
          </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <div className="rounded-[2rem] bg-white p-7 shadow-2xl shadow-ink-900/[0.07] ring-1 ring-slate-200/70 sm:p-10">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink-950 text-gold-400"><MIcon name="user" size={22} /></span>
              <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-ink-900">{t('Welcome back')}</h1>
              <p className="mt-1.5 text-slate-600">{t('Sign in with your staff account to manage the website.')}</p>

              <form onSubmit={onSubmit} className="mt-8 space-y-5" aria-busy={busy}>
                <FormAlert error={error} onDismiss={() => setError(null)} />
                <div>
                  <label className="label" htmlFor="login-email">{t('Email')}</label>
                  <input id="login-email" name="email" type="email" autoComplete="username" required autoFocus className="input" placeholder="name@example.org" />
                </div>
                <div>
                  <label className="label" htmlFor="login-password">{t('Password')}</label>
                  <div className="relative">
                    <input
                      id="login-password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required
                      className="input pr-12" placeholder={t('Your password')} aria-describedby={caps ? 'login-caps' : undefined}
                      onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))} onBlur={() => setCaps(false)}
                    />
                    <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? t('Hide password') : t('Show password')} aria-pressed={show}
                      className="absolute inset-y-0 right-1.5 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink-900">
                      {show
                        ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /></svg>
                        : <MIcon name="eye" />}
                    </button>
                  </div>
                  {caps && <p id="login-caps" className="mt-1.5 flex items-center gap-1.5 text-sm text-amber-700"><MIcon name="alert" size={14} /> {t('Caps Lock is on')}</p>}
                </div>
                <SubmitButton className="btn-primary w-full py-3" pending={busy} pendingLabel={t('Signing in…')}>{t('Sign in')}</SubmitButton>
              </form>
            </div>
            <p className="mt-6 text-center text-sm text-slate-500">
              {t('Forgot your password or need an account? Ask your site administrator.')}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 text-center text-xs text-slate-400 sm:flex-row sm:justify-center sm:gap-4">
          <p>{t('Authorised staff only.')} © {new Date().getFullYear()} {org?.name}</p>
          <span className="hidden h-3 w-px bg-slate-300 sm:block" aria-hidden="true" />
          <PoweredBy tone="light" />
        </div>
      </div>
    </div>
  );
}
