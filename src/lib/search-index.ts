/** Builds one language's search index at build time (see search.ts). */
import ingressJson from '../data/sun-ingress.json';
import { dict, fmt, pathFor, signRoute, dailyRoute, PAIRS, pairRoute, type Locale } from '../i18n';
import { LOCALE_META } from '../i18n/locales';
import { monthNames } from './format';
import { signDates } from './sign-data';
import { decodeIngress, typicalRanges } from './sun-sign';
import { TOOLS } from './tools';
import { SIGNS } from './zodiac';
import type { SearchEntry, SearchIndex } from './search';

export function searchIndex(locale: Locale): SearchIndex {
  const t = dict(locale);
  const kw = t.search.keywords;
  const name = (s: (typeof SIGNS)[number]) => t.zodiac.signs[s].name;
  const dates = signDates(locale);
  const alone = new Intl.DateTimeFormat(LOCALE_META[locale].intl, { month: 'long', timeZone: 'UTC' });
  const toolKeywords = (r: (typeof TOOLS)[number]['route']) => (r === 'calendar-2027' ? kw.calendar : kw[r]);
  const entries: SearchEntry[] = [
    ...SIGNS.map((s) => ({ t: name(s), d: dates[s], u: pathFor(signRoute(s), locale), k: kw.sign })),
    ...TOOLS.map((x) => ({ t: x.title(t), d: x.card(t), u: pathFor(x.route, locale), k: toolKeywords(x.route) })),
    ...SIGNS.map((s) => ({ t: fmt(t.today.forSign, { sign: name(s) }), u: pathFor(dailyRoute(s), locale), k: kw.daily })),
    ...PAIRS.map(([a, b]) => ({ t: fmt(t.compat.resultHeading, { a: name(a), b: name(b) }), d: t.compat.h1, u: pathFor(pairRoute(a, b)!, locale), k: kw.pair })),
    ...(['about', 'contact'] as const).map((r) => ({ t: t.footer[r], u: pathFor(r, locale), k: kw[r] })),
  ];
  return {
    months: monthNames(locale).map((m, i) => [...new Set([m, alone.format(Date.UTC(2001, i, 15))])]),
    starts: typicalRanges(decodeIngress(ingressJson)).map((r) => ({ m: r.start.m, d: r.start.d, entry: SIGNS.indexOf(r.sign) })),
    finder: SIGNS.length + TOOLS.findIndex((x) => x.route === 'signFinder'),
    cusp: t.search.cusp,
    entries,
  };
}
