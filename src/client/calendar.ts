/** Re-renders the calendar's dates (built in UTC) in the visitor's own time zone. */
import { formatWhen, localParts } from '../lib/calendar';
import { readData } from './dom';

interface Data { year: number; months: string[]; dateTime: string; timesNote: string }

export function initCalendar() {
  const data = readData<Data>('cal-data');
  for (const el of document.querySelectorAll<HTMLTimeElement>('time[data-t]')) {
    const t = Number(el.dataset.t);
    el.textContent = formatWhen(localParts(t), data.months, data.year, el.dataset.time ? data.dateTime : undefined);
  }
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const note = document.getElementById('cal-tz');
  if (note && tz) note.textContent = data.timesNote.replace('{tz}', tz.replace(/_/g, ' '));
}
