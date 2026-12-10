/**
 * Low-precision Sun and Moon positions for the "sky today" panel, small enough
 * to ship to the browser (astronomy-engine is ~100 KB). Based on the
 * Astronomical Almanac's low-precision formulae; tests/sky.test.ts checks them
 * against astronomy-engine: Sun within 0.02°, Moon illumination within 2%.
 */
const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;
/** Days since J2000.0 (2000-01-01 12:00 TT ≈ UTC; the 1-minute difference is irrelevant here). */
const daysJ2000 = (utcMs: number) => utcMs / 86400000 - 10957.5;

/** Apparent geocentric ecliptic longitude of the Sun, degrees (tropical). */
export function sunLongitude(utcMs: number): number {
  const d = daysJ2000(utcMs);
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  return norm(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g) - 0.0057);
}

/** Geocentric ecliptic longitude of the Moon, degrees (accuracy ~0.3°). */
export function moonLongitude(utcMs: number): number {
  const d = daysJ2000(utcMs);
  const L = 218.316 + 13.176396 * d;
  const M = (134.963 + 13.064993 * d) * RAD;
  const Ms = (357.529 + 0.98560028 * d) * RAD;
  const D = (297.85 + 12.190749 * d) * RAD;
  const F = (93.272 + 13.22935 * d) * RAD;
  return norm(
    L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D)
      + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F)
      - 0.059 * Math.sin(2 * D - 2 * M) - 0.057 * Math.sin(2 * D - Ms - M),
  );
}

export const MOON_PHASES = [
  'newMoon', 'waxingCrescent', 'firstQuarter', 'waxingGibbous',
  'fullMoon', 'waningGibbous', 'lastQuarter', 'waningCrescent',
] as const;
export type MoonPhase = (typeof MOON_PHASES)[number];

export function moonPhase(utcMs: number) {
  const elongation = norm(moonLongitude(utcMs) - sunLongitude(utcMs));
  return {
    elongation,
    /** Fraction of the disc lit, 0–1 (ignores the Moon's ±5° latitude; error < 1%). */
    illumination: (1 - Math.cos(elongation * RAD)) / 2,
    phase: MOON_PHASES[Math.floor((elongation + 22.5) / 45) % 8] as MoonPhase,
  };
}
