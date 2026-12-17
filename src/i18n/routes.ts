import { DEFAULT_LOCALE, LOCALE_META, LOCALES, type Locale } from './locales';
import { SIGNS, type Sign } from '../lib/zodiac';
import { base } from '../config/site';

/**
 * Every page of the site, with its slug per language (without the /<lang>/ prefix).
 * Slugs use the terms people actually search for in each language.
 */
const STATIC_ROUTES = {
  home: { en: '', it: '', tr: '', az: '', ru: '' },
  signs: { en: 'signs', it: 'segni', tr: 'burclar', az: 'burclar', ru: 'znaki-zodiaka' },
  today: { en: 'sky-today', it: 'cielo-di-oggi', tr: 'gunluk-gokyuzu', az: 'gunun-semasi', ru: 'goroskop-na-segodnya' },
  oracle: { en: 'oracle', it: 'oracolo', tr: 'umay-kartlari', az: 'umay-kartlari', ru: 'orakul' },
  profile: { en: 'big-three', it: 'sole-luna-ascendente', tr: 'buyuk-uclu', az: 'gunes-ay-yukselen', ru: 'solntse-luna-astsendent' },
  compatibility: { en: 'compatibility', it: 'compatibilita', tr: 'burc-uyumu', az: 'burc-uygunlugu', ru: 'sovmestimost' },
  signFinder: { en: 'zodiac-sign-calculator', it: 'calcolo-segno-zodiacale', tr: 'burc-hesaplama', az: 'burc-hesablama', ru: 'kalkulyator-znaka-zodiaka' },
  rising: { en: 'rising-sign-calculator', it: 'calcolo-ascendente', tr: 'yukselen-burc-hesaplama', az: 'yukselen-burc-hesablama', ru: 'raschet-astsendenta' },
  chineseZodiac: { en: 'chinese-zodiac-calculator', it: 'oroscopo-cinese', tr: 'cin-burcu-hesaplama', az: 'serq-teqvimi', ru: 'vostochnyj-goroskop' },
  about: { en: 'about', it: 'chi-siamo', tr: 'hakkimizda', az: 'haqqimizda', ru: 'o-nas' },
  contact: { en: 'contact', it: 'contatti', tr: 'iletisim', az: 'elaqe', ru: 'kontakty' },
  privacy: { en: 'privacy-policy', it: 'informativa-privacy', tr: 'gizlilik-politikasi', az: 'mexfilik-siyaseti', ru: 'politika-konfidentsialnosti' },
  cookies: { en: 'cookie-policy', it: 'cookie-policy', tr: 'cerez-politikasi', az: 'kuki-siyaseti', ru: 'politika-cookie' },
  disclaimer: { en: 'disclaimer', it: 'note-legali', tr: 'sorumluluk-reddi', az: 'mesuliyyetden-imtina', ru: 'otkaz-ot-otvetstvennosti' },
} as const satisfies Record<string, Record<Locale, string>>;

/** Sign page slugs, nested under the "signs" slug: /it/segni/ariete/ */
export const SIGN_SLUGS: Record<Sign, Record<Locale, string>> = {
  aries: { en: 'aries', it: 'ariete', tr: 'koc', az: 'qoc', ru: 'oven' },
  taurus: { en: 'taurus', it: 'toro', tr: 'boga', az: 'buga', ru: 'telets' },
  gemini: { en: 'gemini', it: 'gemelli', tr: 'ikizler', az: 'ekizler', ru: 'bliznetsy' },
  cancer: { en: 'cancer', it: 'cancro', tr: 'yengec', az: 'xerceng', ru: 'rak' },
  leo: { en: 'leo', it: 'leone', tr: 'aslan', az: 'sir', ru: 'lev' },
  virgo: { en: 'virgo', it: 'vergine', tr: 'basak', az: 'qiz', ru: 'deva' },
  libra: { en: 'libra', it: 'bilancia', tr: 'terazi', az: 'terezi', ru: 'vesy' },
  scorpio: { en: 'scorpio', it: 'scorpione', tr: 'akrep', az: 'eqreb', ru: 'skorpion' },
  sagittarius: { en: 'sagittarius', it: 'sagittario', tr: 'yay', az: 'oxatan', ru: 'strelets' },
  capricorn: { en: 'capricorn', it: 'capricorno', tr: 'oglak', az: 'oglaq', ru: 'kozerog' },
  aquarius: { en: 'aquarius', it: 'acquario', tr: 'kova', az: 'dolca', ru: 'vodolei' },
  pisces: { en: 'pisces', it: 'pesci', tr: 'balik', az: 'baliqlar', ru: 'ryby' },
};

/** Yearly astrology calendars (computed sky events). Add a year here when its page should go live. */
export const CALENDAR_YEARS = [2027] as const;
export type CalendarYear = (typeof CALENDAR_YEARS)[number];
/** Calendar slugs, followed by -<year>: /it/calendario-astrologico-2027/ */
const CALENDAR_SLUG: Record<Locale, string> = {
  en: 'astrology-calendar', it: 'calendario-astrologico', tr: 'astroloji-takvimi', az: 'astroloji-teqvimi', ru: 'astrologicheskij-kalendar',
};

/** Daily horoscope per sign: /en/daily-horoscope/aries/. Russian nests under its daily page, whose slug already says it. */
const DAILY_SLUG: Record<Locale, string> = {
  en: 'daily-horoscope', it: 'oroscopo-oggi', tr: 'gunluk-burc-yorumu', az: 'gundelik-ulduz-fali', ru: 'goroskop-na-segodnya',
};

/** Every pair of signs (78, same-sign pairs included), each in zodiac order. Each has a written guide in src/content/<lang>/pairs.json. */
export const PAIRS: readonly (readonly [Sign, Sign])[] = SIGNS.flatMap((a, i) => SIGNS.slice(i).map((b) => [a, b] as const));

export type StaticRouteId = keyof typeof STATIC_ROUTES;
export type SignRouteId = `sign-${Sign}`;
export type PairRouteId = `pair-${Sign}-${Sign}`;
export type CalendarRouteId = `calendar-${CalendarYear}`;
export type DailyRouteId = `daily-${Sign}`;
export type RouteId = StaticRouteId | SignRouteId | PairRouteId | CalendarRouteId | DailyRouteId;

export const ROUTES: Record<RouteId, Record<Locale, string>> = {
  ...STATIC_ROUTES,
  ...(Object.fromEntries(
    SIGNS.map((s) => [
      `sign-${s}`,
      Object.fromEntries(LOCALES.map((l) => [l, `${STATIC_ROUTES.signs[l]}/${SIGN_SLUGS[s][l]}`])),
    ]),
  ) as Record<SignRouteId, Record<Locale, string>>),
  ...(Object.fromEntries(
    PAIRS.map(([a, b]) => [
      `pair-${a}-${b}`,
      Object.fromEntries(LOCALES.map((l) => [l, `${STATIC_ROUTES.compatibility[l]}/${SIGN_SLUGS[a][l]}-${SIGN_SLUGS[b][l]}`])),
    ]),
  ) as Record<PairRouteId, Record<Locale, string>>),
  ...(Object.fromEntries(
    CALENDAR_YEARS.map((y) => [`calendar-${y}`, Object.fromEntries(LOCALES.map((l) => [l, `${CALENDAR_SLUG[l]}-${y}`]))]),
  ) as Record<CalendarRouteId, Record<Locale, string>>),
  ...(Object.fromEntries(
    SIGNS.map((s) => [`daily-${s}`, Object.fromEntries(LOCALES.map((l) => [l, `${DAILY_SLUG[l]}/${SIGN_SLUGS[s][l]}`]))]),
  ) as Record<DailyRouteId, Record<Locale, string>>),
};

export const ROUTE_IDS = Object.keys(ROUTES) as RouteId[];
export const signRoute = (s: Sign): SignRouteId => `sign-${s}`;
export const isSignRoute = (r: RouteId): r is SignRouteId => r.startsWith('sign-');
export const isPairRoute = (r: RouteId): r is PairRouteId => r.startsWith('pair-');
export const isCalendarRoute = (r: RouteId): r is CalendarRouteId => r.startsWith('calendar-');
export const calendarYear = (r: CalendarRouteId) => Number(r.slice(9)) as CalendarYear;
export const calendarRoute = (y: CalendarYear): CalendarRouteId => `calendar-${y}`;
export const isDailyRoute = (r: RouteId): r is DailyRouteId => r.startsWith('daily-');
export const dailyRoute = (s: Sign): DailyRouteId => `daily-${s}`;
export const dailySign = (r: DailyRouteId) => r.slice(6) as Sign;
/** Signs of a pair route, in zodiac order. */
export const pairOf = (r: PairRouteId) => r.slice(5).split('-') as [Sign, Sign];
/** The pair page for two signs (either order), if it has been written. */
export function pairRoute(a: Sign, b: Sign): PairRouteId | null {
  const [x, y] = SIGNS.indexOf(a) <= SIGNS.indexOf(b) ? [a, b] : [b, a];
  const id = `pair-${x}-${y}` as PairRouteId;
  return id in ROUTES ? id : null;
}

/** Absolute path, always with a trailing slash: /it/oroscopo-cinese/ (with the base path in front on GitHub Pages). */
export function pathFor(route: RouteId, locale: Locale): string {
  const slug = ROUTES[route][locale];
  return `${base}/${locale}/${slug ? slug + '/' : ''}`;
}

/** Same page in every language, for hreflang and the language switcher. */
export function alternates(route: RouteId) {
  return LOCALES.map((locale) => ({ locale, path: pathFor(route, locale) }));
}

/**
 * The one hreflang set for a page, used by both the HTML head and the sitemap so they never disagree.
 * x-default: the language chooser at "/" for the home pages, the English page everywhere else.
 */
export function hreflangLinks(route: RouteId): { hreflang: string; path: string }[] {
  return [
    ...alternates(route).map((a) => ({ hreflang: LOCALE_META[a.locale].hreflang, path: a.path })),
    { hreflang: 'x-default', path: route === 'home' ? `${base}/` : pathFor(route, DEFAULT_LOCALE) },
  ];
}
