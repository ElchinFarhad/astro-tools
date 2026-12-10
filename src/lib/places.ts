/**
 * Place search over the city shards in public/cities/ (see scripts/gen-cities.ts).
 * Shared by the rising-sign page and its tests.
 */
import { squash } from './fold';

/** [name, other names (folded, "|"-joined), country code, region, latitude, longitude, IANA time zone] */
export type CityRow = [name: string, alts: string, cc: string, region: string, lat: number, lon: number, tz: string];

/** The country whose places a page's visitors most often mean (none for English). */
export const HOME_COUNTRY: Record<string, string | undefined> = { it: 'IT', tr: 'TR', az: 'AZ' };

/**
 * Places whose name, or one of its other names, starts with the typed text.
 * Rows come sorted by population. Order:
 * 1. exact matches ("Bakı" → Baku before Bakırköy);
 * 2. places in the page's home country (on the az page "Gən" → Gəncə before Genoa);
 * 3. places whose own name starts with the text;
 * 4. places matched only through another name ("King" → Kingston before Brooklyn, a.k.a. Kings County).
 */
export function matchPlaces(rows: CityRow[], query: string, home?: string, max = 8): CityRow[] {
  const q = squash(query);
  if (q.length < 2) return [];
  const exact: CityRow[] = [], local: CityRow[] = [], own: CityRow[] = [], other: CityRow[] = [];
  for (const row of rows) {
    const name = squash(row[0]);
    const alts = row[1] ? row[1].split('|').map((a) => a.replace(/[^a-z0-9]/g, '')) : [];
    if (name === q || alts.includes(q)) exact.push(row);
    else if (!name.startsWith(q) && !alts.some((n) => n.startsWith(q))) continue;
    else if (row[2] === home) { if (local.length < max) local.push(row); }
    else if (name.startsWith(q)) { if (own.length < max) own.push(row); }
    else if (other.length < max) other.push(row);
  }
  return [...exact, ...local, ...own, ...other].slice(0, max);
}
