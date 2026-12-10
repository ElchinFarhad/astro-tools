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
