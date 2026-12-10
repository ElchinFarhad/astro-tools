/**
 * Generates public/cities/<key>.json: the GeoNames "cities15000" list (every
 * populated place with at least 15,000 inhabitants, ~34,000 places) split by
 * the first two letters of each name, so the rising-sign page only downloads
 * the slice matching what the visitor types (10–20 KB gzipped).
 *
 * Input (not committed, ~3 MB): download into data-raw/geonames/ and unzip:
 *   https://download.geonames.org/export/dump/cities15000.zip
 *   https://download.geonames.org/export/dump/admin1CodesASCII.txt
 * Also writes src/data/countries.json (the country codes in use).
 * Licence: GeoNames, CC BY 4.0 (attribution on the page and in the footer credits).
 *
 * Row format: [name, alternate names (folded, "|"-joined), country code,
 *              region, latitude, longitude, IANA time zone]
 * Rows are sorted by population, largest first. A place appears in every shard
 * one of its names starts with. Alternate names (Latin script only) are kept
 * for every place in Italy, Turkey and Azerbaijan and for places of 100,000+
 * elsewhere, so "Roma", "Londra", "Moskova", "Bakı" and "Gəncə" all work.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fold, shardKey } from '../src/lib/fold.ts';

const RAW = 'data-raw/geonames';
const OUT = 'public/cities';
const ALT_COUNTRIES = new Set(['IT', 'TR', 'AZ']);
const LATIN = /^[A-Za-zÀ-ɏəƏǝƎḀ-ỿ' .\-’]+$/;

/** GeoNames sometimes spells Azerbaijani ə with the look-alike ǝ (U+01DD). */
const fixLetters = (s: string) => s.replace(/ǝ/g, 'ə').replace(/Ǝ/g, 'Ə');

const admin1 = new Map<string, string>();
for (const line of readFileSync(`${RAW}/admin1CodesASCII.txt`, 'utf8').split('\n')) {
  const [code, name] = line.split('\t');
  if (code && name) admin1.set(code, fixLetters(name));
}

type Row = [string, string, string, string, number, number, string];
const shards = new Map<string, { pop: number; row: Row }[]>();
let places = 0;
for (const line of readFileSync(`${RAW}/cities15000.txt`, 'utf8').split('\n')) {
  if (!line) continue;
  const f = line.split('\t');
  const [name, ascii, alts, lat, lon, cc, adm, pop, tz] = [fixLetters(f[1]), f[2], f[3], f[4], f[5], f[8], f[10], Number(f[14]), f[17]];
  const names = [name];
  const seen = new Set([fold(name)]);
  const add = (n: string) => { const k = fold(n); if (!seen.has(k)) { seen.add(k); names.push(n); } };
  add(ascii);
  if (ALT_COUNTRIES.has(cc) || pop >= 100000) {
    for (const a of alts.split(',')) if (a && a.length <= 40 && LATIN.test(a) && a !== a.toUpperCase()) add(a);
  }
  const row: Row = [name, names.slice(1).map(fold).join('|'), cc, admin1.get(`${cc}.${adm}`) ?? '',
    Math.round(Number(lat) * 1000) / 1000, Math.round(Number(lon) * 1000) / 1000, tz];
  for (const key of new Set(names.map(shardKey))) {
    if (!shards.has(key)) shards.set(key, []);
    shards.get(key)!.push({ pop, row });
  }
  places++;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [key, list] of shards) {
  list.sort((a, b) => b.pop - a.pop);
  writeFileSync(`${OUT}/${key}.json`, JSON.stringify(list.map((x) => x.row)));
}
// Country codes in use, so the page can carry their names in its own language (built in Rising.astro).
const countries = [...new Set([...shards.values()].flatMap((l) => l.map((x) => x.row[2])))].sort();
writeFileSync('src/data/countries.json', JSON.stringify(countries) + '\n');
console.log(`${places} places in ${shards.size} shards → ${OUT}/`);
