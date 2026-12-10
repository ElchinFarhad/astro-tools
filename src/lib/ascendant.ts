/**
 * Ascendant, Moon and Sun positions for a birth moment, small enough to ship
 * to the browser (~3 KB instead of astronomy-engine's ~47 KB gzipped).
 *
 * Formulas: Jean Meeus, "Astronomical Algorithms" (2nd ed.):
 *  - mean sidereal time at Greenwich (12.4), mean obliquity (22.2),
 *  - main terms of nutation (22, low-precision form: ±0.5"),
 *  - the Moon's longitude from the 59 periodic terms of table 47.A (±10").
 * tests/ascendant.test.ts checks them against astronomy-engine and against
 * published reference charts.
 */
const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;

/** Julian Day (UT) of a UTC instant. */
export const julianDay = (utcMs: number) => utcMs / 86400000 + 2440587.5;

/**
 * ΔT = TT − UT in seconds, the polynomial fits of Espenak & Meeus (NASA, 2006)
 * for 1900–2150. Only the Moon needs it: ~70 s moves the Moon by ~0.01°.
 */
export function deltaT(year: number): number {
  const y = year;
  if (y < 1920) { const t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
  if (y < 1941) { const t = y - 1920; return 21.2 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3; }
  if (y < 1961) { const t = y - 1950; return 29.07 + 0.407 * t - t ** 2 / 233 + t ** 3 / 2547; }
  if (y < 1986) { const t = y - 1975; return 45.45 + 1.067 * t - t ** 2 / 260 - t ** 3 / 718; }
  if (y < 2005) { const t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
  if (y < 2050) { const t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t ** 2; }
  return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
}

/** Nutation in longitude and obliquity (degrees), Meeus ch. 22 low-precision terms. */
function nutation(T: number) {
  const om = (125.04452 - 1934.136261 * T) * RAD;
  const L = (280.4665 + 36000.7698 * T) * RAD;
  const Lm = (218.3165 + 481267.8813 * T) * RAD;
  const dpsi = (-17.2 * Math.sin(om) - 1.32 * Math.sin(2 * L) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * om)) / 3600;
  const deps = (9.2 * Math.cos(om) + 0.57 * Math.cos(2 * L) + 0.1 * Math.cos(2 * Lm) - 0.09 * Math.cos(2 * om)) / 3600;
  return { dpsi, deps };
}

/** True obliquity of the ecliptic, degrees. */
export function obliquity(utcMs: number): number {
  const T = (julianDay(utcMs) - 2451545) / 36525;
  const eps0 = 23.4392911111 - (46.815 * T + 0.00059 * T ** 2 - 0.001813 * T ** 3) / 3600;
  return eps0 + nutation(T).deps;
}

/** Apparent sidereal time at Greenwich, degrees. */
export function greenwichSiderealTime(utcMs: number): number {
  const jd = julianDay(utcMs);
  const T = (jd - 2451545) / 36525;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T ** 2 - T ** 3 / 38710000;
  const { dpsi } = nutation(T);
  return norm(gmst + dpsi * Math.cos(obliquity(utcMs) * RAD));
}

/**
 * Ecliptic longitude of the Ascendant (degrees, tropical) for an instant and a
 * place (latitude north positive, longitude east positive). The Ascendant is
 * the point of the ecliptic rising on the eastern horizon.
 */
export function ascendant(utcMs: number, lat: number, lon: number): number {
  const ramc = (greenwichSiderealTime(utcMs) + lon) * RAD;
  const eps = obliquity(utcMs) * RAD;
  const phi = lat * RAD;
  return norm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps))) / RAD);
}

/** Midheaven: the ecliptic degree culminating on the meridian. */
export function midheaven(utcMs: number, lon: number): number {
  const ramc = (greenwichSiderealTime(utcMs) + lon) * RAD;
  const eps = obliquity(utcMs) * RAD;
  return norm(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) / RAD);
}

// Table 47.A: multiples of D, M, M', F and the coefficient of sin() in 1e-6 degrees.
const MOON_TERMS: readonly (readonly [number, number, number, number, number])[] = [
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618],
  [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066],
  [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980],
  [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888],
  [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689],
  [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236],
  [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069], [2, -2, -1, 0, 2048], [2, 0, 1, -2, -1773],
  [2, 0, 0, 2, -1595], [4, -1, -1, 0, 1215], [0, 0, 2, 2, -1110], [3, 0, -1, 0, -892],
  [2, 1, 1, 0, -810], [4, -1, -2, 0, 759], [0, 2, -1, 0, -713], [2, 2, -1, 0, -700],
  [2, 1, -2, 0, 691], [2, -1, 0, -2, 596], [4, 0, 1, 0, 549], [0, 0, 4, 0, 537],
  [4, -1, 0, 0, 520], [1, 0, -2, 0, -487], [2, 1, 0, -2, -399], [0, 0, 2, -2, -381],
  [1, 1, 1, 0, 351], [3, 0, -2, 0, -340], [4, 0, -3, 0, 330], [2, -1, 2, 0, 327],
  [0, 2, 1, 0, -323], [1, 1, -1, 0, 299], [2, 0, 3, 0, 294],
];

/** Apparent geocentric ecliptic longitude of the Moon, degrees (tropical, of date). */
export function moonLongitudeApparent(utcMs: number): number {
  const year = new Date(utcMs).getUTCFullYear();
  const T = (julianDay(utcMs + deltaT(year) * 1000) - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T ** 2 + T ** 3 / 538841 - T ** 4 / 65194000;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T ** 2 + T ** 3 / 545868 - T ** 4 / 113065000;
  const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T ** 2 + T ** 3 / 24490000;
  const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T ** 2 + T ** 3 / 69699 - T ** 4 / 14712000;
  const F = 93.272095 + 483202.0175233 * T - 0.0036539 * T ** 2 - T ** 3 / 3526000 + T ** 4 / 863310000;
  const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T ** 2;
  let sum = 0;
  for (const [d, m, mp, f, c] of MOON_TERMS) {
    const arg = (d * D + m * M + mp * Mp + f * F) * RAD;
    sum += c * Math.sin(arg) * (m === 0 ? 1 : Math.abs(m) === 1 ? E : E * E);
  }
  sum += 3958 * Math.sin(A1 * RAD) + 1962 * Math.sin((Lp - F) * RAD) + 318 * Math.sin(A2 * RAD);
  return norm(Lp + sum / 1e6 + nutation(T).dpsi);
}

/** Sign index 0–11 (Aries…Pisces) and position within the sign of an ecliptic longitude. */
export function splitLongitude(lon: number) {
  const l = norm(lon);
  const sign = Math.floor(l / 30);
  const inSign = l - sign * 30;
  let deg = Math.floor(inSign);
  let min = Math.round((inSign - deg) * 60);
  if (min === 60) { deg += 1; min = 0; }
  return { sign, deg, min, inSign };
}
