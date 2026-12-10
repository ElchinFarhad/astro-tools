/**
 * Generates src/data/sun-constellations.json: for each year 2025–2040, the date
 * ranges in which the Sun is inside each zodiacal constellation, using the
 * official IAU boundaries (astronomy-engine's Constellation(), J2000 coordinates).
 * Used on sign pages ("In the real sky…"). Dates are UTC calendar days.
 */
import * as Astronomy from 'astronomy-engine';
import { writeFileSync } from 'node:fs';

const observer = new Astronomy.Observer(0, 0, 0);
const out: Record<number, { c: string; start: string; end: string }[]> = {};
const iso = (d: Date) => d.toISOString().slice(0, 10);

for (let year = 2025; year <= 2040; year++) {
  const spans: { c: string; start: string; end: string }[] = [];
  let prev = '';
  // Start a little before Jan 1 so the first span has a real start date.
  for (let t = Date.UTC(year - 1, 11, 1); t < Date.UTC(year + 1, 0, 31); t += 3600000) {
    const date = new Date(t);
    const eq = Astronomy.Equator(Astronomy.Body.Sun, date, observer, false, true);
    const c = Astronomy.Constellation(eq.ra, eq.dec).symbol;
    if (c !== prev) {
      if (spans.length) spans[spans.length - 1].end = iso(new Date(t - 86400000 / 24));
      spans.push({ c, start: iso(date), end: '' });
      prev = c;
    }
  }
  spans.pop(); // last span is cut off by the loop end
  out[year] = spans.filter((s) => s.start.slice(0, 4) === String(year) || s.end.slice(0, 4) === String(year));
}
writeFileSync(new URL('../src/data/sun-constellations.json', import.meta.url), JSON.stringify(out));
console.log('sun-constellations.json', out[2027].map((s) => `${s.c} ${s.start}..${s.end}`).join(' | '));
