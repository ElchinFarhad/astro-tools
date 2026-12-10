/** Static facts about the 12 tropical zodiac signs. Order = ecliptic order from 0° (Aries). */
export const SIGNS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
] as const;
export type Sign = (typeof SIGNS)[number];

export type Element = 'fire' | 'earth' | 'air' | 'water';
export type Modality = 'cardinal' | 'fixed' | 'mutable';
export type Planet =
  | 'sun' | 'moon' | 'mercury' | 'venus' | 'mars' | 'jupiter'
  | 'saturn' | 'uranus' | 'neptune' | 'pluto';

const ELEMENTS: Element[] = ['fire', 'earth', 'air', 'water'];
const MODALITIES: Modality[] = ['cardinal', 'fixed', 'mutable'];

/** Traditional rulers; modern co-rulers where they differ (Scorpio, Aquarius, Pisces). */
const RULERS: Record<Sign, { traditional: Planet; modern?: Planet }> = {
  aries: { traditional: 'mars' },
  taurus: { traditional: 'venus' },
  gemini: { traditional: 'mercury' },
  cancer: { traditional: 'moon' },
  leo: { traditional: 'sun' },
  virgo: { traditional: 'mercury' },
  libra: { traditional: 'venus' },
  scorpio: { traditional: 'mars', modern: 'pluto' },
  sagittarius: { traditional: 'jupiter' },
  capricorn: { traditional: 'saturn' },
  aquarius: { traditional: 'saturn', modern: 'uranus' },
  pisces: { traditional: 'jupiter', modern: 'neptune' },
};

export const SIGN_SYMBOLS: Record<Sign, string> = {
  aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍',
  libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓',
};

export interface SignFacts {
  sign: Sign;
  index: number;
  element: Element;
  modality: Modality;
  polarity: 'positive' | 'negative';
  ruler: Planet;
  modernRuler?: Planet;
  symbol: string;
}

export function signFacts(sign: Sign): SignFacts {
  const index = SIGNS.indexOf(sign);
  return {
    sign,
    index,
    element: ELEMENTS[index % 4],
    modality: MODALITIES[index % 3],
    polarity: index % 2 === 0 ? 'positive' : 'negative',
    ruler: RULERS[sign].traditional,
    modernRuler: RULERS[sign].modern,
    symbol: SIGN_SYMBOLS[sign],
  };
}
