import { CSSProperties, KeyboardEvent, ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface SelectOption {
  value: string;
  label: string;
  /** Extra text shown in the menu only. */
  hint?: string;
  lang?: string;
}

interface Props {
  options: SelectOption[];
  /** Controlled value. Omit and use defaultValue + name for plain HTML forms. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Submits the value with a surrounding <form> through a hidden input. */
  name?: string;
  id?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  disabled?: boolean;
  /** field: full-width form control. pill: compact rounded control for toolbars and the header. */
  variant?: 'field' | 'pill';
  /** Icon shown before the selected label. */
  icon?: ReactNode;
  /** Shown on the button instead of the option label (e.g. a short code on phones). */
  display?: (option: SelectOption | undefined) => ReactNode;
  align?: 'start' | 'end';
  className?: string;
}

/**
 * A styled replacement for <select>: the button and the open menu follow the site's design,
 * which native <select> menus cannot. Implements the ARIA listbox pattern (arrow keys, Home/End,
 * Enter/Space, Escape, type-ahead).
 */
export function Select({
  options, value, defaultValue, onChange, name, id, disabled, variant = 'field', icon, display, align = 'start', className = '', ...aria
}: Props) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '');
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<CSSProperties>({});
  const auto = useId();
  const buttonId = id ?? `select-${auto}`;
  const listId = `${buttonId}-list`;
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });

  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === current));
  const selected = options.find((o) => o.value === current);

  function choose(i: number) {
    const opt = options[i];
    if (!opt) return;
    if (value === undefined) setInner(opt.value);
    if (opt.value !== current) onChange?.(opt.value);
    close();
  }

  function openMenu(at = selectedIndex) {
    if (disabled || options.length === 0) return;
    place();
    setActive(at);
    setOpen(true);
  }

  /** The menu floats above the page (so cards and scroll areas never clip it), anchored to the button. */
  function place() {
    const rect = button.current?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom;
    const up = below < 280 && rect.top > below; // open upwards when there is more room above
    setPos({
      position: 'fixed',
      minWidth: rect.width,
      ...(up ? { bottom: window.innerHeight - rect.top + 8 } : { top: rect.bottom + 8 }),
      ...(align === 'end' ? { right: window.innerWidth - rect.right } : { left: rect.left }),
      maxHeight: Math.max(160, Math.min(288, (up ? rect.top : below) - 16)),
      transformOrigin: up ? 'bottom' : 'top',
    });
  }

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) button.current?.focus();
  }

  // Focus the menu when it opens; keep the active option in view.
  useLayoutEffect(() => {
    if (open) list.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, listId]);

  // Close when clicking anywhere else.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !list.current?.contains(t)) close(false);
    };
    const onMove = () => place();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open]);

  function typeAhead(key: string) {
    const now = Date.now();
    typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : '') + key.toLowerCase(), at: now };
    const start = open ? active : selectedIndex;
    const order = [...options.slice(start + 1), ...options.slice(0, start + 1)];
    const hit = order.find((o) => o.label.toLowerCase().startsWith(typed.current.text));
    return hit ? options.indexOf(hit) : -1;
  }

  function onButtonKey(e: KeyboardEvent) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openMenu(e.key === 'ArrowUp' ? Math.max(0, selectedIndex - 1) : selectedIndex);
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const i = typeAhead(e.key);
      if (i >= 0) choose(i);
    }
  }

  function onListKey(e: KeyboardEvent) {
    const last = options.length - 1;
    const moves: Record<string, () => number> = {
      ArrowDown: () => Math.min(last, active + 1),
      ArrowUp: () => Math.max(0, active - 1),
      Home: () => 0,
      End: () => last,
      PageDown: () => Math.min(last, active + 8),
      PageUp: () => Math.max(0, active - 8),
    };
    if (moves[e.key]) {
      e.preventDefault();
      setActive(moves[e.key]());
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      close(false);
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const i = typeAhead(e.key);
      if (i >= 0) setActive(i);
    }
  }

  const chevron = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
      className={`shrink-0 text-slate-500 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} aria-hidden>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );

  const trigger =
    variant === 'pill'
      ? 'inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-3 font-display text-[0.8125rem] font-semibold text-ink-900 transition hover:border-slate-300 hover:bg-white focus-visible:border-brand-700 focus-visible:ring-4 focus-visible:ring-brand-700/15 focus-visible:outline-none'
      : `input flex items-center justify-between gap-2 text-left ${open ? 'border-brand-700 ring-4 ring-brand-700/15' : ''}`;

  return (
    <div ref={root} className={`relative ${variant === 'field' ? 'w-full' : 'inline-block'} ${className}`}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        ref={button}
        id={buttonId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={aria['aria-label']}
        aria-describedby={aria['aria-describedby']}
        className={trigger}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onButtonKey}
      >
        {icon && <span className="shrink-0 text-brand-700">{icon}</span>}
        <span className="min-w-0 flex-1 truncate">{display ? display(selected) : (selected?.label ?? '')}</span>
        {chevron}
      </button>

      {open && createPortal(
        <ul
          ref={list}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={buttonId}
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKey}
          style={pos}
          className="menu-pop z-[60] w-max max-w-[min(22rem,calc(100vw-1.5rem))] overflow-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-ink-900/10 focus:outline-none"
        >
          {options.map((o, i) => {
            const isSelected = o.value === current;
            return (
              <li
                key={`${o.value}-${i}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={isSelected}
                lang={o.lang}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2 text-sm transition-colors ${
                  i === active ? 'bg-slate-100' : ''
                } ${isSelected ? 'font-semibold text-brand-700' : 'text-ink-900'}`}
              >
                <span className="min-w-0">
                  <span className="block truncate">{o.label}</span>
                  {o.hint && <span className="block text-xs font-normal text-slate-500">{o.hint}</span>}
                </span>
                {isSelected && (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>,
        document.body,
      )}
    </div>
  );
}
