import { useLocation } from 'react-router';
import { DEFAULT_LOGO_LIGHT, useSite } from '../../lib/site';
import { isRecordPage, RouteSkeleton } from './skeletons';

/**
 * Placeholder of the management layout (sidebar, top bar, page outline), shown while the management code
 * or the session is loading, so a reload keeps the frame on screen and only the page content fills in.
 * Kept free of other management imports: it is part of the main bundle.
 */
export function ShellSkeleton() {
  const { settings } = useSite();
  const logo = settings?.theme.logoLightUrl || DEFAULT_LOGO_LIGHT;
  return (
    <div className="manage-ui min-h-screen" aria-busy="true">
      <aside className="fixed inset-y-3 left-3 hidden w-[17rem] flex-col overflow-hidden rounded-2xl bg-ink-900 shadow-xl shadow-ink-900/20 lg:flex" aria-hidden>
        <div className="px-5 pt-6 pb-5">
          <img src={logo} alt="" className="h-11 w-auto" />
          <div className="mt-4 h-2.5 w-24 rounded bg-white/10" />
        </div>
        <div className="mx-3 mb-6 h-9 rounded-xl bg-white/[0.06]" />
        <div className="space-y-6 px-6">
          {[2, 7, 4, 3].map((n, g) => (
            <div key={g} className="space-y-4">
              <div className="h-2 w-20 rounded bg-white/10" />
              {Array.from({ length: n }, (_, i) => <div key={i} className="h-3 rounded bg-white/[0.07]" style={{ width: `${55 + ((i * 17 + g * 11) % 35)}%` }} />)}
            </div>
          ))}
        </div>
      </aside>
      <div className="workspace lg:pr-3 lg:pl-[18.5rem]">
        <div className="p-3 lg:px-0"><div className="h-14 rounded-2xl bg-white ring-1 ring-slate-900/[0.05]" /></div>
        <div className="flex min-h-[calc(100vh-5.75rem)] flex-col rounded-t-2xl bg-white ring-1 ring-slate-900/[0.05] lg:mb-3 lg:rounded-2xl">
          <PageSkeleton />
        </div>
      </div>
    </div>
  );
}

/** Outline of the page at this address, with the padding ManageShell gives it. */
function PageSkeleton() {
  const { pathname } = useLocation();
  return (
    <div className={`w-full min-w-0 ${isRecordPage(pathname) ? 'one-card' : 'mx-auto max-w-[1680px] px-4 py-6 sm:px-8 sm:py-8 xl:px-10'}`}>
      <RouteSkeleton pathname={pathname} />
    </div>
  );
}
