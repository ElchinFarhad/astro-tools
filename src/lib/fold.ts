/**
 * Search folding for place names: lower case, no accents, the Turkish and
 * Azerbaijani letters mapped to their Latin base (ı/İ → i, ə → e, ş → s …),
 * so "Bakı", "Baki" and "BAKI" all match, as do "Gəncə" and "Gence"; Cyrillic is
 * transliterated, so "Москва" finds Moscow.
 */
/** Russian Cyrillic → Latin (simple scientific-style transliteration), so "Москва" and "Moskva" match. */
const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya', і: 'i', ї: 'i', є: 'e', ґ: 'g', ў: 'u', қ: 'k', ң: 'n', ү: 'u', ұ: 'u', ө: 'o', һ: 'h', ә: 'e', ғ: 'g',
};

export function fold(s: string): string {
  return s
    .toLowerCase().replace(/[\u0400-\u04ff]/g, (c) => CYR[c] ?? c)
    .replace(/[ıİ]/g, 'i').replace(/[əƏǝƎ]/g, 'e').replace(/ß/g, 'ss').replace(/[’ʻʼ`]/g, "'")
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Letters only (a–z), used for the shard key and for matching across spaces, hyphens and apostrophes. */
export const squash = (s: string) => fold(s).replace(/[^a-z0-9]/g, '');

/** Which city shard holds names starting with this text: its first two letters, or "_" for anything else. */
export function shardKey(s: string): string {
  const k = squash(s).slice(0, 2);
  return /^[a-z]{2}$/.test(k) ? k : '_';
}
