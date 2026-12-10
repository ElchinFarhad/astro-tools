/**
 * Sun-sign compatibility as traditional astrology describes it: the aspect
 * between the two signs and how their elements, qualities and polarities
 * combine. Deliberately no score: tradition gives none.
 */
import { signAspect, signDistance, type SignAspect } from './sky-events';
import { signFacts, type Element, type Modality, type Sign } from './zodiac';

const EL_ORDER: Element[] = ['fire', 'earth', 'air', 'water'];
const MOD_ORDER: Modality[] = ['cardinal', 'fixed', 'mutable'];
const key = <T extends string>(order: T[], a: T, b: T) =>
  (order.indexOf(a) <= order.indexOf(b) ? `${a}-${b}` : `${b}-${a}`);

/** Unordered pairs, always written in EL_ORDER / MOD_ORDER order (the i18n keys). */
export const ELEMENT_PAIRS = ['fire-fire', 'fire-earth', 'fire-air', 'fire-water', 'earth-earth', 'earth-air',
  'earth-water', 'air-air', 'air-water', 'water-water'] as const;
export const MODALITY_PAIRS = ['cardinal-cardinal', 'cardinal-fixed', 'cardinal-mutable', 'fixed-fixed',
  'fixed-mutable', 'mutable-mutable'] as const;
export type ElementPair = (typeof ELEMENT_PAIRS)[number];
export type ModalityPair = (typeof MODALITY_PAIRS)[number];

export interface Comparison {
  aspect: SignAspect;
  /** Signs apart the short way round, 0–6. */
  distance: number;
  elements: ElementPair;
  modalities: ModalityPair;
  polarity: 'positive' | 'negative' | 'mixed';
}

export function compare(a: Sign, b: Sign): Comparison {
  const fa = signFacts(a), fb = signFacts(b);
  const d = signDistance(a, b);
  return {
    aspect: signAspect(a, b),
    distance: Math.min(d, 12 - d),
    elements: key(EL_ORDER, fa.element, fb.element) as ElementPair,
    modalities: key(MOD_ORDER, fa.modality, fb.modality) as ModalityPair,
    polarity: fa.polarity === fb.polarity ? fa.polarity : 'mixed',
  };
}
