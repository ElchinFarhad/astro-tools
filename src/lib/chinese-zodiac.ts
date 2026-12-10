import type { YMD } from './dates';

export const ANIMALS = [
  'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake',
  'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig',
] as const;
export type Animal = (typeof ANIMALS)[number];
export const CN_ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'] as const;
export type CnElement = (typeof CN_ELEMENTS)[number];

export interface CnyTable { firstYear: number; cny: number[]; lichun: number[] }

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Animal, element and yin/yang of a Chinese year (named by the Gregorian year it starts in). */
export function yearProperties(year: number) {
  const stem = mod(year - 4, 10); // 4 CE = Jia-Zi (Yang Wood Rat)
  return {
    animal: ANIMALS[mod(year - 4, 12)] as Animal,
    element: CN_ELEMENTS[Math.floor(stem / 2)] as CnElement,
    yinYang: (stem % 2 === 0 ? 'yang' : 'yin') as 'yin' | 'yang',
  };
}

function entry(table: number[], firstYear: number, year: number): YMD {
  const v = table[year - firstYear];
  if (v === undefined) throw new RangeError('year outside supported range');
  return { y: year, m: Math.floor(v / 100), d: v % 100 };
}

const cmp = (a: YMD, b: YMD) => (a.y - b.y) || (a.m - b.m) || (a.d - b.d);

export interface ChineseZodiacResult {
  /** Gregorian year in which this birth's Chinese year began. */
  chineseYear: number;
  animal: Animal;
  element: CnElement;
  yinYang: 'yin' | 'yang';
  newYear: YMD;
  nextNewYear: YMD;
  /** Born in January/February before that year's New Year: the previous year's animal applies. */
  beforeNewYear: boolean;
  /** Year as counted from Lichun (start of spring), used in BaZi / Four Pillars. */
  lichunYear: number;
  /** Lichun of the birth's calendar year: the boundary that matters when the two systems disagree. */
  lichun: YMD;
}

export function chineseZodiac(t: CnyTable, date: YMD): ChineseZodiacResult {
  const thisNy = entry(t.cny, t.firstYear, date.y);
  const chineseYear = cmp(date, thisNy) >= 0 ? date.y : date.y - 1;
  const lichunThis = entry(t.lichun, t.firstYear, date.y);
  const lichunYear = cmp(date, lichunThis) >= 0 ? date.y : date.y - 1;
  return {
    chineseYear,
    ...yearProperties(chineseYear),
    newYear: entry(t.cny, t.firstYear, chineseYear),
    nextNewYear: entry(t.cny, t.firstYear, chineseYear + 1),
    beforeNewYear: chineseYear < date.y,
    lichunYear,
    lichun: lichunThis,
  };
}
