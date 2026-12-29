import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { useT } from '../../lib/i18n';
import { MIcon } from './ManageLayout';

/** Text is shown as given: translate it with t() before passing it. */
export interface ConfirmOptions {
  /** The question, e.g. "Delete this sermon?" */
  title: string;
  /** What it is about, e.g. the record's name. */
  subject?: ReactNode;
  /** What will happen, e.g. "This cannot be undone." */
  message?: ReactNode;
  /** The action itself, e.g. "Delete sermon", never just "OK". */
  confirmLabel: string;
  icon?: string;
  /** Red, for deleting and refunds. */
  danger?: boolean;
}

type Ask = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<Ask | null>(null);

/**
 * Asks before an action, in place of the browser's confirm():
 *   if (!(await confirm({ title, confirmLabel, danger: true }))) return;
 * Escape, a click outside, and going to another page all count as "no".
 */
export function useConfirm(): Ask {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return ask;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t, lang } = useT();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDialogElement>(null);
  const answer = useRef<((yes: boolean) => void) | null>(null);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);

  const settle = useCallback((yes: boolean) => {
    answer.current?.(yes);
    answer.current = null;
    ref.current?.close();
  }, []);
  const ask = useCallback<Ask>((next) => {
    answer.current?.(false);
    setOptions(next);
    return new Promise((resolve) => { answer.current = resolve; });
  }, []);

  // A native modal dialog: it keeps focus inside, and opens above the media viewer (also a dialog).
  useEffect(() => {
    if (options && ref.current && !ref.current.open) ref.current.showModal();
  }, [options]);
  useEffect(() => () => settle(false), [pathname, settle]);

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog
        ref={ref} role="alertdialog" lang={lang} aria-labelledby="confirm-title" aria-describedby="confirm-text"
        onClose={() => settle(false)}
        onClick={(e) => { if (e.target === e.currentTarget) settle(false); }}
        onKeyDown={(e) => e.stopPropagation()} // keep page shortcuts (arrows in the media viewer, Ctrl+K) quiet
        className="confirm-dialog m-auto w-[min(27rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-ink-900 shadow-2xl"
      >
        {options && (
          <div className="manage-ui workspace bg-white">
            <div className="flex gap-4 p-5 sm:p-6">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${options.danger ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                <MIcon name={options.icon ?? (options.danger ? 'trash' : 'check')} size={20} />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <h2 id="confirm-title" className="font-display text-lg leading-snug font-semibold break-words">{options.title}</h2>
                <div id="confirm-text" className="space-y-2">
                  {options.subject && <p className="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium break-words">{options.subject}</p>}
                  {options.message && <p className="mt-1.5 text-sm text-slate-600">{options.message}</p>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap-reverse justify-end gap-2 rounded-b-2xl border-t border-slate-200 bg-slate-50 px-5 py-4 max-sm:[&>*]:grow sm:px-6">
              {/* First in the dialog, so it has focus on opening: pressing Enter by mistake does nothing. */}
              <button type="button" className="btn-secondary" onClick={() => settle(false)}>{t('No, go back')}</button>
              <button type="button" className={options.danger ? 'btn-danger' : 'btn-primary'} onClick={() => settle(true)}>{options.confirmLabel}</button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
