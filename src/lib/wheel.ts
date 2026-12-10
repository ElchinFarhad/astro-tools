/**
 * Geometry for the zodiac wheel. Coordinates are centred on (0,0), SVG y-down.
 * Traditional chart orientation: 0° Aries at 9 o'clock, longitude increasing
 * counter-clockwise (so Cancer is at the bottom, Libra on the right).
 */
const RAD = Math.PI / 180;
export const pt = (r: number, lon: number): [number, number] => [
  +(-r * Math.cos(lon * RAD)).toFixed(2),
  +(r * Math.sin(lon * RAD)).toFixed(2),
];

/** Annular sector from lon a0 to a1 (a1 > a0, < 180° span). */
export function wedge(rIn: number, rOut: number, a0: number, a1: number): string {
  const [x0, y0] = pt(rOut, a0), [x1, y1] = pt(rOut, a1), [x2, y2] = pt(rIn, a1), [x3, y3] = pt(rIn, a0);
  return `M${x0} ${y0}A${rOut} ${rOut} 0 0 0 ${x1} ${y1}L${x2} ${y2}A${rIn} ${rIn} 0 0 1 ${x3} ${y3}Z`;
}

/** Arc for text along the ring that always reads left-to-right, upright. */
export function textArc(r: number, a0: number, a1: number): string {
  const mid = (a0 + a1) / 2;
  const lowerHalf = Math.sin(mid * RAD) > 0;
  if (lowerHalf) {
    const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
    return `M${x0} ${y0}A${r} ${r} 0 0 0 ${x1} ${y1}`;
  }
  const [x0, y0] = pt(r, a1), [x1, y1] = pt(r, a0);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
}

/** Arc along a circle from lon 0 to `lon` (counter-clockwise), for the Sun's trail. */
export function trail(r: number, lon: number): string {
  if (lon <= 0.01) return '';
  const [x0, y0] = pt(r, 0), [x1, y1] = pt(r, Math.min(lon, 359.99));
  return `M${x0} ${y0}A${r} ${r} 0 ${lon > 180 ? 1 : 0} 0 ${x1} ${y1}`;
}

export const isLowerHalf = (lon: number) => Math.sin(lon * RAD) > 0;
