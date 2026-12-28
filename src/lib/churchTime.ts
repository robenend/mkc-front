import type { Lang } from './i18n';

/**
 * Class times are always in the church's local time (Ethiopia, UTC+3 all year), wherever the person
 * using the page is. Mirrors apps/api/src/common/time.ts and the Ethiopian formats in
 * apps/api/src/telegram/messages.ts, so previews match what people receive.
 */
const OFFSET_MS = 3 * 3600_000;
const OFFSET = '+03:00';

/** ISO → church-local "YYYY-MM-DDTHH:mm", for <input type="datetime-local">. */
export const toChurchInput = (value: string | Date) => new Date(+new Date(value) + OFFSET_MS).toISOString().slice(0, 16);

/** A church-local "YYYY-MM-DDTHH:mm" → ISO. */
export const fromChurchInput = (value: string) => (value ? new Date(`${value}:00${OFFSET}`).toISOString() : null);

/** A Date whose local getters and formatters read church time. For display only, never for sending or comparing with now. */
export const churchLocal = (value: string | Date) => new Date(toChurchInput(value));

/** Whether an instant falls on today's date in church time. */
export const isChurchToday = (value: string | Date) => toChurchInput(value).slice(0, 10) === toChurchInput(new Date()).slice(0, 10);

const MONTHS: Record<Lang, string[]> = {
  en: ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'],
  am: ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'],
  om: ['Fulbaana', 'Onkoloolessa', 'Sadaasa', 'Muddee', 'Amajjii', 'Guraandhala', 'Bitootessa', 'Ebla', 'Caamsaa', 'Waxabajjii', 'Adoolessa', 'Hagayya', 'Qaammee'],
};
const PARTS: Record<Lang, [string, string, string, string]> = {
  en: ['at night', 'in the morning', 'in the afternoon', 'in the evening'],
  am: ['ሌሊት', 'ጠዋት', 'ከሰዓት', 'ምሽት'],
  om: ['halkan', 'ganama', 'waaree booda', 'galgala'],
};

/** "15 Tahsas 2019", in church time. */
export function ethiopianDate(value: string | Date, lang: Lang): string {
  const parts = new Intl.DateTimeFormat('en-u-ca-ethiopic-nu-latn', { timeZone: 'Africa/Addis_Ababa', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(value));
  const get = (type: string) => parseInt(parts.find((p) => p.type === type)?.value ?? '', 10);
  const month = MONTHS[lang][get('month') - 1];
  return `${lang === 'am' ? `${month} ${get('day')}` : `${get('day')} ${month}`} ${get('year')}`;
}

/** "15 Tahsas", in church time. */
export const ethiopianDayMonth = (value: string | Date, lang: Lang) => ethiopianDate(value, lang).replace(/ \d+$/, '');

/** Day and month name apart, for calendar blocks. */
export function ethiopianDayParts(value: string | Date, lang: Lang): { day: string; month: string } {
  const text = ethiopianDayMonth(value, lang);
  const day = text.match(/\d+/)?.[0] ?? '';
  return { day, month: text.replace(day, '').trim() };
}

/** "18:00", "19:30" → "12:00–1:30 in the evening" on the Ethiopian clock. */
export function ethiopianClock(start: string, end: string | null | undefined, lang: Lang): string {
  if (!start) return '';
  const read = (hhmm: string) => {
    const [h, m] = hhmm.split(':');
    return { clock: `${(+h + 6) % 12 || 12}:${m}`, part: PARTS[lang][Math.floor(+h / 6)] };
  };
  const say = (clock: string, part: string) => (lang === 'am' ? `${part} ${clock}` : `${clock} ${part}`);
  const a = read(start);
  if (!end) return say(a.clock, a.part);
  const b = read(end);
  return a.part === b.part ? say(`${a.clock}–${b.clock}`, a.part) : `${say(a.clock, a.part)} – ${say(b.clock, b.part)}`;
}

/** "15 Tahsas 2019, 12:00–1:30 in the evening" for a session. */
export function ethiopianWhen(startsAt: string | Date, endsAt: string | Date | null | undefined, lang: Lang): string {
  return `${ethiopianDate(startsAt, lang)}${lang === 'am' ? '፣' : ','} ${ethiopianClock(toChurchInput(startsAt).slice(11), endsAt ? toChurchInput(endsAt).slice(11) : null, lang)}`;
}
