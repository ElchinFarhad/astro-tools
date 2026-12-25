/**
 * Site search, run in the browser over a small per-language index (src/pages/[lang]/search.json.ts).
 * Understands sign names, pairs of signs, birthdays ("30 April", "30.04") and the site's sections.
 */
import { fold } from './fold';

/** t = title, d = second line, u = path, k = extra words to match (never shown). */
export interface SearchEntry { t: string; d?: string; u: string; k: string }
export interface SearchIndex {
  /** Month names 1–12, each with its forms ("май", "мая"). */
  months: string[][];
  /** First day of each sign's usual dates; `entry` is the sign page's position in `entries`. */
  starts: { m: number; d: number; entry: number }[];
  /** Position of the sign calculator, suggested for birthdays next to a sign change. */
  finder: number;
  cusp: string;
  entries: SearchEntry[];
}

const words = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
const commonPrefix = (a: string, b: string) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };

/** Day and month in the query, if there is one. Dates are read day first, as the site writes them. */
export function parseBirthday(q: string, months: string[][]): { m: number; d: number } | null {
  const valid = (d: number, m: number) => (m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2024, m, 0)).getUTCDate() ? { m, d } : null);
  const num = q.match(/(?:^|\s)(\d{1,2})[./-](\d{1,2})(?:[./-]\d{2,4})?(?=\s|$)/);
  if (num) return valid(+num[1], +num[2]) ?? valid(+num[2], +num[1]);
  const toks = words(q);
  const day = toks.map((w) => w.match(/^(\d{1,2})(?:st|nd|rd|th)?$/)?.[1]).find(Boolean);
  if (!day) return null;
  // The month whose name shares the longest start with a word of the query ("apr", "aprel", "aprelin").
  let best = 0, month = 0, tie = false;
  for (const w of toks) {
    if (!/^[a-z]{3,}$/.test(w)) continue;
    months.forEach((forms, i) => {
      const n = Math.max(...forms.map((f) => { const x = words(f)[0] ?? ''; const c = commonPrefix(w, x); return c >= Math.min(3, x.length) && c >= Math.min(w.length, x.length) - 1 ? c : 0; }));
      if (n > best) { best = n; month = i + 1; tie = false; } else if (n && n === best && month !== i + 1) tie = true;
    });
  }
  return best && !tie ? valid(+day, month) : null;
}

function byBirthday(ix: SearchIndex, { m, d }: { m: number; d: number }): SearchEntry[] {
  const day = (mm: number, dd: number) => Date.UTC(2024, mm - 1, dd) / 864e5;
  const at = day(m, d), year = 366;
  // Latest start on or before the date, going round the year.
  const since = ix.starts.map((s) => (((at - day(s.m, s.d)) % year) + year) % year);
  const i = since.indexOf(Math.min(...since));
  const next = (i + 1) % 12;
  const untilNext = (((day(ix.starts[next].m, ix.starts[next].d) - at) % year) + year) % year;
  const out = [ix.entries[ix.starts[i].entry]];
  const finder = { ...ix.entries[ix.finder], d: ix.cusp };
  if (since[i] <= 1) out.push(ix.entries[ix.starts[(i + 11) % 12].entry], finder);
  else if (untilNext <= 1) out.push(ix.entries[ix.starts[next].entry], finder);
  return out;
}

export function search(ix: SearchIndex, query: string, limit = 8): SearchEntry[] {
  const date = parseBirthday(query, ix.months);
  if (date) return byBirthday(ix, date);
  const all = words(query).filter((w) => w.length > 1);
  const toks = [...new Set(all)];
  if (!toks.length) return [];
  const docs = ix.entries.map((e) => ({ e, t: words(e.t), k: words(`${e.d ?? ''} ${e.k}`) }));
  // A word matches from its start ("vir" → Virgo), or with an ending added ("boğanın" → Boğa).
  const hit = (tok: string, w: string) => w === tok ? 1 : w.startsWith(tok) ? 0.8 : w.length >= 3 && tok.startsWith(w) && tok.length - w.length <= 4 ? 0.7 : 0;
  const best = (tok: string, ws: string[]) => ws.reduce((x, w) => Math.max(x, hit(tok, w)), 0);
  const scores = docs.map(() => 0);
  const inTitle = docs.map(() => new Set<string>());
  for (const tok of toks) {
    const s = docs.map((x, i) => { const a = best(tok, x.t); if (a) inTitle[i].add(tok); return Math.max(a, best(tok, x.k) * 0.6); });
    const n = s.filter(Boolean).length;
    if (!n) continue;
    const rarity = Math.log(1 + docs.length / n); // words on every page ("sign") count for little
    // The same sign typed twice means that sign with itself.
    const twice = all.filter((w) => w === tok).length > 1;
    s.forEach((v, i) => { scores[i] += v * rarity * (twice && docs[i].t.filter((w) => hit(tok, w)).length > 1 ? 2 : 1); });
  }
  const ranked = docs
    .map((x, i) => ({ e: x.e, i, score: scores[i] * (0.6 + 0.4 * Math.min(1, inTitle[i].size / x.t.length)) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);
  return ranked.filter((x) => x.score >= ranked[0].score * 0.5).slice(0, limit).map((x) => x.e);
}
