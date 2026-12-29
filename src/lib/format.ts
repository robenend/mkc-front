import { getLang, LOCALES } from './i18n';

/** Locale for dates and numbers in the chosen language. */
export const locale = () => LOCALES[getLang()];

export function formatDate(value: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { dateStyle: 'long' }) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat(locale(), opts).format(d);
}

/**
 * "18:00" → "6:00 PM"; with an end, "6:00–7:30 PM" or "11:00 AM – 12:30 PM". Written the same in every
 * language: local words for the part of the day would read as the Ethiopian clock.
 */
export function clock12(start: string, end?: string | null): string {
  const read = (hhmm: string) => {
    const [h, m] = hhmm.split(':');
    return { clock: `${+h % 12 || 12}:${m}`, half: +h < 12 ? 'AM' : 'PM' };
  };
  const a = read(start);
  if (!end) return `${a.clock} ${a.half}`;
  const b = read(end);
  return a.half === b.half ? `${a.clock}–${b.clock} ${b.half}` : `${a.clock} ${a.half} – ${b.clock} ${b.half}`;
}

/** "6:00 PM", in this browser's time zone. */
export function formatClock(value: string | Date | null | undefined) {
  const local = value ? toLocalInput(new Date(value)) : '';
  return local ? clock12(local.slice(11)) : '';
}

/** "24 Dec 2026, 6:00 PM", in this browser's time zone. */
export function formatDateTime(value: string | Date | null | undefined) {
  const date = formatDate(value, { dateStyle: 'medium' });
  return date && `${date}, ${formatClock(value)}`;
}

/** A service time as typed in Settings. Afternoon times typed the 24-hour way get AM/PM; anything else is left as written. */
export const serviceTime = (text: string | null | undefined) => (text ?? '').replace(/\b(1[3-9]|2[0-3]):[0-5]\d\b/g, (x) => clock12(x));

export function formatMoney(amount: number | string | null | undefined, currency = 'ETB') {
  if (amount === null || amount === undefined || amount === '') return '';
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(amount));
  } catch {
    return `${Number(amount).toLocaleString()} ${currency}`;
  }
}

/** For <input type="datetime-local">: ISO → local "YYYY-MM-DDTHH:mm". */
export function toLocalInput(value: string | Date | null | undefined) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}
