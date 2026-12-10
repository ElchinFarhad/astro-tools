/**
 * Generates src/data/cny.json: Chinese New Year (Spring Festival) dates and
 * Lichun (start of spring, Sun at 315°) dates, 1899–2101.
 *
 * Computed with astronomy-engine using the rules of the current Chinese
 * calendar (Shixian rules, as used by the Purple Mountain Observatory and the
 * Hong Kong Observatory tables):
 *  - A lunar month starts on the civil day (China time) of a new moon.
 *  - Month 11 is the month containing the winter solstice (Sun at 270°).
 *  - If the solstice-to-solstice span ("sui") holds 13 months, the first month
 *    in it that contains no principal term (zhongqi, Sun at a multiple of 30°)
 *    is a leap month and gets no number.
 *  - New Year = start of month 1 = second regular month after month 11.
 * Days are counted in China time: UTC+8 from 1929, Beijing local mean time
 * (UTC+7:45:40) before that, as the calendar of the time did.
 *
 * Format: { firstYear, cny: [MMDD…], lichun: [MMDD…] } (index = year - firstYear).
 */
import * as Astronomy from 'astronomy-engine';
import { writeFileSync } from 'node:fs';

const DAY = 86400000;
const offsetMs = (d: Date) => (d.getUTCFullYear() < 1929 ? (7 * 3600 + 45 * 60 + 40) * 1000 : 8 * 3600 * 1000);
/** Civil day number in China time (days since 1970-01-01 there). */
const chinaDay = (d: Date) => Math.floor((d.getTime() + offsetMs(d)) / DAY);
const dayToDate = (n: number) => new Date(n * DAY);

function solstice(year: number): Date {
  const t = Astronomy.SearchSunLongitude(270, new Date(Date.UTC(year, 11, 1)), 40);
  if (!t) throw new Error('solstice ' + year);
  return t.date;
}

/** China civil day of the new moon starting the month that contains `day`. */
function monthStartOnOrBefore(day: number): number {
  let t = Astronomy.SearchMoonPhase(0, dayToDate(day - 32), 40)!;
  let best = chinaDay(t.date);
  for (;;) {
    const next = Astronomy.SearchMoonPhase(0, t.AddDays(1), 40)!;
    const nd = chinaDay(next.date);
    if (nd > day) return best;
    best = nd;
    t = next;
  }
}

/** Successive month-start days from `startDay` (inclusive), `count` of them. */
function monthStarts(startDay: number, count: number): number[] {
  const out = [startDay];
  let t = Astronomy.SearchMoonPhase(0, dayToDate(startDay - 1), 3)!;
  while (out.length < count) {
    t = Astronomy.SearchMoonPhase(0, t.AddDays(1), 40)!;
    out.push(chinaDay(t.date));
  }
  return out;
}

/** China civil days on which principal terms (Sun at k·30°) fall, between two days. */
function principalTermDays(fromDay: number, toDay: number): number[] {
  const out: number[] = [];
  let date = dayToDate(fromDay - 1);
  const sun = Astronomy.SunPosition(date).elon;
  let lon = (Math.floor(sun / 30) + 1) * 30 % 360;
  for (;;) {
    const t = Astronomy.SearchSunLongitude(lon, date, 40)!;
    const d = chinaDay(t.date);
    if (d > toDay) return out;
    out.push(d);
    date = t.AddDays(1).date;
    lon = (lon + 30) % 360;
  }
}

function newYearDay(year: number): number {
  const m11a = monthStartOnOrBefore(chinaDay(solstice(year - 1)));
  const m11b = monthStartOnOrBefore(chinaDay(solstice(year)));
  const starts = monthStarts(m11a, 15);
  const n = starts.indexOf(m11b); // number of months in the sui: 12 or 13
  if (n !== 12 && n !== 13) throw new Error(`sui ${year}: ${n} months`);
  let leapIndex = -1;
  if (n === 13) {
    const terms = principalTermDays(m11a, m11b);
    for (let i = 1; i < 13; i++) {
      const has = terms.some((d) => d >= starts[i] && d < starts[i + 1]);
      if (!has) { leapIndex = i; break; }
    }
  }
  // Month 12 is index 1, month 1 is index 2 — shifted by one if a leap month comes first.
  return starts[leapIndex === 1 || leapIndex === 2 ? 3 : 2];
}

const mmdd = (day: number) => { const d = dayToDate(day); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };

const firstYear = 1899, lastYear = 2101;
const cny: number[] = [], lichun: number[] = [];
for (let y = firstYear; y <= lastYear; y++) {
  cny.push(mmdd(newYearDay(y)));
  const lc = Astronomy.SearchSunLongitude(315, new Date(Date.UTC(y, 0, 25)), 20)!;
  lichun.push(mmdd(chinaDay(lc.date)));
}
writeFileSync(new URL('../src/data/cny.json', import.meta.url), JSON.stringify({ firstYear, cny, lichun }));
console.log('cny.json:', cny.length, 'years; sample', cny.slice(1990 - firstYear, 1992 - firstYear), cny.slice(2033 - firstYear, 2035 - firstYear));
