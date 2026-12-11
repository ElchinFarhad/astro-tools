/**
 * Astrology terminology per locale: the preferred wording, and wording that must
 * not appear anywhere in that locale's strings or content (tests/localization.test.ts).
 * The readable version, with notes, is docs/localization.md.
 */
export interface Term { en: string; it: string; tr: string; az: string }

/** Preferred terms, used consistently in navigation, pages, metadata and help text. */
export const GLOSSARY: Record<string, Term> = {
  zodiacSign: { en: 'zodiac sign', it: 'segno zodiacale', tr: 'burç', az: 'bürc' },
  horoscope: { en: 'horoscope', it: 'oroscopo', tr: 'burç yorumu', az: 'ulduz falı' },
  dailyHoroscope: { en: 'daily horoscope', it: 'oroscopo del giorno', tr: 'günlük burç yorumu', az: 'gündəlik ulduz falı' },
  birthChart: { en: 'birth chart', it: 'tema natale', tr: 'doğum haritası', az: 'doğum xəritəsi' },
  risingSign: { en: 'rising sign (ascendant)', it: 'ascendente', tr: 'yükselen burç', az: 'yüksələn bürc' },
  rulingPlanet: { en: 'ruling planet', it: 'pianeta governatore', tr: 'yönetici gezegen', az: 'idarəçi planet' },
  planetaryPosition: { en: 'position', it: 'posizione', tr: 'konum', az: 'mövqe' },
  transit: { en: '(planet) in/enters (sign)', it: 'entra in', tr: 'burcuna geçiş', az: 'bürcünə keçid' },
  retrograde: { en: 'retrograde', it: 'retrogrado', tr: 'retro', az: 'retroqrad' },
  house: { en: 'house (solar house)', it: 'casa (casa solare)', tr: 'ev (güneş evi)', az: 'ev (günəş evi)' },
  moonPhase: { en: 'Moon phase', it: 'fase lunare', tr: 'Ay evresi', az: 'Ay fazası' },
  newMoon: { en: 'new moon', it: 'luna nuova', tr: 'yeni ay', az: 'yeni ay' },
  fullMoon: { en: 'full moon', it: 'luna piena', tr: 'dolunay', az: 'bədirlənmiş ay' },
  compatibility: { en: 'compatibility', it: 'compatibilità', tr: 'burç uyumu', az: 'bürclərin uyğunluğu' },
  element: { en: 'Fire, Earth, Air, Water', it: 'Fuoco, Terra, Aria, Acqua', tr: 'Ateş, Toprak, Hava, Su', az: 'Od, Torpaq, Hava, Su' },
  modality: { en: 'cardinal, fixed, mutable', it: 'cardinale, fisso, mobile', tr: 'öncü, sabit, değişken', az: 'kardinal, sabit, dəyişkən' },
};

/** Wording to avoid, per locale: wrong-register terms, inconsistent synonyms and leakage from a neighbouring language. */
export const AVOID: Record<'en' | 'it' | 'tr' | 'az', { re: RegExp; why: string }[]> = {
  en: [
    { re: /\bpredictions? (?:for|about) you\b/i, why: 'never present the horoscope as a prediction' },
  ],
  it: [
    { re: /pianet[ai] dominant[ei]/i, why: 'use "pianeta governatore"' },
    { re: /pianeta guida/i, why: 'use "pianeta governatore"' },
    { re: /oroscopo giornaliero/i, why: 'use "oroscopo del giorno"' },
    { re: /[ışğə]/, why: 'Turkish/Azerbaijani letters in Italian' },
  ],
  tr: [
    { re: /\bfal(ı|ın|lar)?\b/i, why: 'use "burç yorumu"; "fal" means fortune-telling' },
    { re: /ə/, why: 'Azerbaijani letter in Turkish' },
    { re: /\bbürc/i, why: 'Azerbaijani spelling; Turkish is "burç"' },
    { re: /\bulduz\b/i, why: 'Azerbaijani word' },
  ],
  az: [
    { re: /\bburç/i, why: 'Turkish spelling; Azerbaijani is "bürc"' },
    { re: /\byükselen\b/i, why: 'Turkish; Azerbaijani is "yüksələn"' },
    { re: /\bgezegen/i, why: 'Turkish; Azerbaijani is "planet"' },
    { re: /\byorum/i, why: 'Turkish; Azerbaijani is "yozum"' },
    { re: /(^|[^\p{L}])(için|değil|çok|şimdi|gibi|bugün|haritası)(?![\p{L}])/iu, why: 'Turkish word in Azerbaijani' },
    { re: /\p{L}+(iyor|ıyor|uyor|üyor)/u, why: 'Turkish present tense in Azerbaijani' },
    { re: /\btam Ay\b(?! tutulması)/, why: 'use "bədirlənmiş ay" for the full moon' },
    { re: /\bhamisi/i, why: 'the ruling planet is "idarəçi planet"' },
  ],
};
