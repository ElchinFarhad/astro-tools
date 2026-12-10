/**
 * Search folding for place names: lower case, no accents, the Turkish and
 * Azerbaijani letters mapped to their Latin base (ı/İ → i, ə → e, ş → s …),
 * so "Bakı", "Baki" and "BAKI" all match, as do "Gəncə" and "Gence".
 */
export function fold(s: string): string {
  return s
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
