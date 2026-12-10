/**
 * Generates src/data/sun-ingress.json: every instant the Sun enters a tropical
 * zodiac sign (apparent geocentric ecliptic longitude of date = 0°, 30°, … 330°)
 * from late 1899 to early 2101, computed with astronomy-engine (VSOP87-based,
 * accuracy well under a minute for these dates).
 *
 * Format (compact, ~6 KB gzipped):
 *   { firstSign, firstMinute, deltas }  — minutes since Unix epoch (UTC);
 *   ingress i has sign (firstSign + i) % 12 and minute firstMinute + sum(deltas[0..i-1]).
 */
import * as Astronomy from 'astronomy-engine';
import { writeFileSync } from 'node:fs';

const start = new Date(Date.UTC(1899, 11, 1));
const end = new Date(Date.UTC(2101, 1, 1));

// First ingress after start: Sagittarius→Capricorn (270°) in Dec 1899.
let lon = 270;
let t = Astronomy.SearchSunLongitude(lon, start, 40);
if (!t) throw new Error('initial search failed');

const minutes: number[] = [];
const firstSign = Math.round(lon / 30) % 12; // 9 = Capricorn (0 = Aries)
while (t && t.date < end) {
  minutes.push(Math.round(t.date.getTime() / 60000));
  lon = (lon + 30) % 360;
  t = Astronomy.SearchSunLongitude(lon, t.AddDays(20), 20);
  if (!t) throw new Error(`search failed after ${minutes.length} ingresses`);
}

const deltas = minutes.slice(1).map((m, i) => m - minutes[i]);
const out = { source: 'astronomy-engine ' + 'SearchSunLongitude (tropical, apparent)', firstSign, firstMinute: minutes[0], deltas };
writeFileSync(new URL('../src/data/sun-ingress.json', import.meta.url), JSON.stringify(out));
console.log(`sun-ingress.json: ${minutes.length} ingresses, ${new Date(minutes[0] * 60000).toISOString()} → ${new Date(minutes.at(-1)! * 60000).toISOString()}`);
