/**
 * Generates public/cities/<key>.json: the GeoNames "cities15000" list (every
 * populated place with at least 15,000 inhabitants, ~34,000 places) split by
 * the first two letters of each name, so the rising-sign page only downloads
 * the slice matching what the visitor types (10–20 KB gzipped).
 *
 * Input (not committed): download into data-raw/geonames/ and unzip:
 *   https://download.geonames.org/export/dump/cities15000.zip
 *   https://download.geonames.org/export/dump/admin1CodesASCII.txt
 *   https://download.geonames.org/export/dump/alternateNamesV2.zip (~200 MB, ~700 MB unzipped;
 *   only its en/it/tr/az rows are read, for the names shown on each language's pages)
 * Also writes src/data/countries.json (the country codes in use).
 * Licence: GeoNames, CC BY 4.0 (attribution on the page and in the footer credits).
 *
 * Row format: [name, alternate names (folded, "|"-joined), country code,
 *              region, latitude, longitude, IANA time zone, localized names?]
 * Localized names: { lang: [city, region] } for it/tr/az/ru, only where they differ
 * from the default name ("" = same as the default), so the Italian page shows
 * "Milano, Lombardia" and the Turkish page "İzmir, İzmir" rather than GeoNames' English.
 * Rows are sorted by population, largest first. A place appears in every shard
 * one of its names starts with. Alternate names (Latin script only) are kept
 * for every place in Italy, Turkey and Azerbaijan and for places of 100,000+
 * elsewhere, so "Roma", "Londra", "Moskova", "Bakı" and "Gəncə" all work.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fold, shardKey } from '../src/lib/fold.ts';

const RAW = 'data-raw/geonames';
const OUT = 'public/cities';
const ALT_COUNTRIES = new Set(['IT', 'TR', 'AZ']);
const LATIN = /^[A-Za-zÀ-ɏəƏǝƎḀ-ỿ' .\-’]+$/;

/** GeoNames sometimes spells Azerbaijani ə with the look-alike ǝ (U+01DD). */
const fixLetters = (s: string) => s.replace(/ǝ/g, 'ə').replace(/Ǝ/g, 'Ə');

const admin1 = new Map<string, { name: string; id: string }>();
for (const line of readFileSync(`${RAW}/admin1CodesASCII.txt`, 'utf8').split('\n')) {
  const [code, name, , id] = line.split('\t');
  if (code && name) admin1.set(code, { name: fixLetters(name), id });
}

// English pages use GeoNames' default names, which are already English.
const LANGS = ['it', 'tr', 'az', 'ru'] as const;
/** Each language's own alphabet: a name in another script or transliteration ("Gäncä" in Italian) is skipped. */
const ALPHABET: Record<(typeof LANGS)[number], RegExp> = {
  it: /^[A-Za-zÀÈÉÌÍÒÓÙÚàèéìíòóùú' .\-’]+$/,
  tr: /^[A-Za-zÇĞİÖŞÜçğıöşüÂÎÛâîû' .\-’]+$/,
  az: /^[A-Za-zÇĞİÖŞÜƏçğıöşüə' .\-’]+$/,
  ru: /^[А-ЯЁа-яё' .\-’]+$/,
};
type Lang = (typeof LANGS)[number];
/** Best name per place and language: preferred names first, never historic or colloquial ones. */
const localNames = new Map<string, Partial<Record<Lang, { name: string; score: number }>>>();
const ALT_FILE = `${RAW}/alternateNamesV2.txt`;
if (!existsSync(ALT_FILE)) throw new Error(`${ALT_FILE} missing: see the header of this script`);
const wanted = new Set<string>();
const cityLines = readFileSync(`${RAW}/cities15000.txt`, 'utf8').split('\n');
for (const line of cityLines) if (line) wanted.add(line.split('\t')[0]);
for (const { id } of admin1.values()) wanted.add(id);
for await (const line of createInterface({ input: createReadStream(ALT_FILE, 'utf8'), crlfDelay: Infinity })) {
  const f = line.split('\t');
  const lang = f[2] as Lang;
  if (!LANGS.includes(lang) || !wanted.has(f[1])) continue;
  const [name, preferred, short, colloquial, historic] = [fixLetters(f[3]), f[4], f[5], f[6], f[7]];
  if (colloquial === '1' || historic === '1' || !ALPHABET[lang].test(name) || name.length > 40) continue;
  // Preferred names first, then short ones ("New York" over "New York kenti").
  const score = (preferred === '1' ? 2 : 0) + (short === '1' ? 1 : 0);
  const m = localNames.get(f[1]) ?? {};
  if (!m[lang] || score > m[lang]!.score) m[lang] = { name, score };
  localNames.set(f[1], m);
}
const localName = (id: string, lang: Lang) => localNames.get(id)?.[lang]?.name;

type Local = Partial<Record<Lang, [string, string]>>;
type Row = [string, string, string, string, number, number, string] | [string, string, string, string, number, number, string, Local];
const shards = new Map<string, { pop: number; row: Row }[]>();
let places = 0;
for (const line of cityLines) {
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
  const region = admin1.get(`${cc}.${adm}`);
  const local: Local = {};
  for (const lang of LANGS) {
    // GeoNames' Italian names for Turkish and Azerbaijani places are mostly historical
    // ("Smirne", "Cesarea in Cappadocia"); Italian pages use the places' own names there.
    const src = lang === 'it' && (cc === 'TR' || cc === 'AZ') ? (cc === 'TR' ? 'tr' : 'az') : lang;
    const c = localName(f[0], src);
    let r = region && localName(region.id, src);
    // GeoNames capitalises Russian region types ("Новосибирская Область"); Russian writes them in lower case.
    if (lang === 'ru' && r) r = r.replace(/ (Область|Край|Автономный Округ|Округ|Район)(?=$|[ ,])/g, (m) => m.toLowerCase());
    const city = c && c !== name ? c : '';
    const reg = r && r !== region!.name ? r : '';
    // The Russian name is also searchable: fold() transliterates it ("Москва" → "moskva").
    if (lang === 'ru' && c) add(c);
    if (city || reg) local[lang] = [city, reg];
  }
  const base = [name, names.slice(1).map(fold).join('|'), cc, region?.name ?? '',
    Math.round(Number(lat) * 1000) / 1000, Math.round(Number(lon) * 1000) / 1000, tz] as const;
  const row: Row = Object.keys(local).length ? [...base, local] : [...base];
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
