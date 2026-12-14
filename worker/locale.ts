/** Picks the best supported locale from an Accept-Language header (RFC 9110 q-values). */
export function pickLocale(header: string | null, supported: readonly string[], fallback: string): string {
  if (!header) return fallback;
  const prefs = header
    .split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      return { lang: tag.split('-')[0], q: q ? Number(q.slice(2)) : 1, i };
    })
    .filter((p) => p.lang && p.lang !== '*' && Number.isFinite(p.q) && p.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return prefs.find((p) => supported.includes(p.lang))?.lang ?? fallback;
}

/** Countries whose main language we offer (ISO 3166-1 alpha-2, as Cloudflare reports them). */
export const COUNTRY_LOCALE: Record<string, string> = {
  IT: 'it', SM: 'it', VA: 'it', // Italy, San Marino, Vatican City
  TR: 'tr', // Türkiye
  AZ: 'az', // Azerbaijan
  RU: 'ru', BY: 'ru', KZ: 'ru', KG: 'ru', // Russia, Belarus, Kazakhstan, Kyrgyzstan
};

/** Name of the cookie the language menu sets when a visitor picks a language. */
export const LANG_COOKIE = 'umay_lang';

export function cookieLocale(cookieHeader: string | null, supported: readonly string[]): string | null {
  const m = cookieHeader?.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([a-z]{2})(?:;|$)`));
  return m && supported.includes(m[1]) ? m[1] : null;
}

/**
 * Starting language for "/":
 * 1. the language the visitor picked before (cookie),
 * 2. the language of the country they are in,
 * 3. their browser's languages,
 * 4. English.
 */
export function chooseLocale(
  req: { cookie: string | null; country: string | null; acceptLanguage: string | null },
  supported: readonly string[],
  fallback: string,
): string {
  const saved = cookieLocale(req.cookie, supported);
  if (saved) return saved;
  const byCountry = req.country ? COUNTRY_LOCALE[req.country.toUpperCase()] : undefined;
  if (byCountry && supported.includes(byCountry)) return byCountry;
  return pickLocale(req.acceptLanguage, supported, fallback);
}
