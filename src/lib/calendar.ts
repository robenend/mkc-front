/** "Add to calendar" helpers: a Google Calendar link and an .ics file for Apple, Outlook and phones. */
export interface CalendarEvent { title: string; startsAt: string; endsAt?: string | null; location?: string | null; address?: string | null; summary?: string | null; url?: string }

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** Events without an end time are shown as two hours long. */
const endOf = (e: CalendarEvent) => (e.endsAt ? new Date(e.endsAt) : new Date(new Date(e.startsAt).getTime() + 2 * 3600_000));
const place = (e: CalendarEvent) => [e.location, e.address].filter(Boolean).join(', ');

export function googleCalendarUrl(e: CalendarEvent) {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${stamp(new Date(e.startsAt))}/${stamp(endOf(e))}`,
    details: [e.summary, e.url].filter(Boolean).join('\n\n'),
    location: place(e),
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');

export function downloadIcs(e: CalendarEvent) {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Church website//Events//EN', 'BEGIN:VEVENT',
    `UID:${stamp(new Date(e.startsAt))}-${e.title.replace(/\W+/g, '').slice(0, 30)}@church`,
    `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(new Date(e.startsAt))}`, `DTEND:${stamp(endOf(e))}`,
    `SUMMARY:${esc(e.title)}`,
    place(e) && `LOCATION:${esc(place(e))}`,
    (e.summary || e.url) && `DESCRIPTION:${esc([e.summary, e.url].filter(Boolean).join('\n\n'))}`,
    e.url && `URL:${e.url}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean);
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${e.title.replace(/[^\w-]+/g, '-').toLowerCase()}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Map search link for an address. */
export const mapsUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
