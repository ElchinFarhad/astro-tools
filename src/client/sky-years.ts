import { EARLIEST_YEAR, LATEST_YEAR, timeline, type Timeline, type YearJSON } from '../lib/sky-events';

// One lazily loaded chunk per year (~1.5 KB gzipped each).
const loaders = import.meta.glob<YearJSON>('../data/sky/*.json', { import: 'default' });
const yearCache = new Map<number, Promise<YearJSON>>();
const loadYear = (y: number) => {
  if (!yearCache.has(y)) yearCache.set(y, loaders[`../data/sky/${y}.json`]());
  return yearCache.get(y)!;
};
/** The selected year plus the next one, so "next change" works in late December. */
export async function loadTimeline(y: number): Promise<Timeline> {
  const ys = [y, y + 1].filter((v) => v >= EARLIEST_YEAR && v <= LATEST_YEAR);
  return timeline(await Promise.all(ys.map(loadYear)));
}
