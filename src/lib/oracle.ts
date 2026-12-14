/**
 * UMAY Oracle: the twelve original cards and the four themes. The texts live in
 * src/content/<lang>/oracle.json (fixed, hand-written passages: symbolic prompts
 * for reflection, never predictions). Art: line drawings on a 48×48 grid.
 */
/** 'general' is the default reading when no topic is chosen. */
export const THEMES = ['general', 'love', 'career', 'friendship', 'growth'] as const;
export type Theme = (typeof THEMES)[number];

export const CARDS = ['lantern', 'hourglass', 'key', 'bridge', 'compass', 'seed', 'mirror', 'feather', 'mountain', 'thread', 'well', 'crescent'] as const;
export type Card = (typeof CARDS)[number];

export const CARD_ART: Record<Card, string> = {
  lantern: 'M24 4v4M20 8h8l3.5 6h-15zM17 14v18h14V14M15 32h18l-2.5 5h-13zM24 18.5c3.2 3.3 3.2 6.6 0 9.6-3.2-3-3.2-6.3 0-9.6zM19.5 41h9',
  hourglass: 'M13 6h22M13 42h22M16 6c0 9.5 8 12.5 8 18s-8 8.5-8 18M32 6c0 9.5-8 12.5-8 18s8 8.5 8 18M19 37.5h10L24 32z',
  key: 'M10 24a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M23 24h19M36.5 24v6M41.5 24v4.5M14 24h5',
  bridge: 'M3 31h42M7 31c4.5-10 10.5-14.5 17-14.5S36.5 21 41 31M11 31v8M37 31v8M24 16.5V31M17 19.5V31M31 19.5V31M8 39h6M34 39h6',
  compass: 'M24 7a17 17 0 1 0 0 34a17 17 0 1 0 0-34M24 12.5l4.2 11.5L24 35.5 19.8 24zM19.8 24h8.4M24 3.5v3.5M24 41v3.5',
  seed: 'M24 41V24M24 29c-6.5 0-10.5-4-10.5-10.5 6.5 0 10.5 4 10.5 10.5zM24 25c0-6.5 4-10.5 10.5-10.5 0 6.5-4 10.5-10.5 10.5zM13 41h22M17 44.5h14',
  mirror: 'M24 5.5c7.2 0 11.5 6 11.5 13.2S31.2 32 24 32s-11.5-6.1-11.5-13.3S16.8 5.5 24 5.5zM24 32v10M18.5 42.5h11M18.5 13.5c-1.6 2-2.3 4.2-2.3 6.6',
  feather: 'M37 6C22 9 13.5 20 11 42M37 6c2.5 13.5-6 23.5-21.5 25.5M17.5 31l8.5-2M19.5 24.5l8.5-3M23.5 18l7.5-3.5M28.5 12l5.5-3',
  mountain: 'M3 41l15-23 7 10.5 5.5-7.5L45 41zM13.5 25.5l4.5 4 3.5-3.2M31 24l2.5 2.5 2-1.8M3 41h42',
  thread: 'M13 9h22M13 39h22M16.5 9v30M31.5 9v30M16.5 15l15 6.5M16.5 23l15 6.5M16.5 31.5l15-2.5M31.5 31c6 1.8 8.5 6 10 10.5',
  well: 'M9 21h30M13 21v18h22V21M11 15.5L24 7l13 8.5zM24 15.5V27M21 27h6M18 33c3.6 2 8.4 2 12 0M8.5 39h31',
  crescent: 'M31 7a17 17 0 1 0 0 34a13 13 0 1 1 0-34zM37.5 11l1.2 2.6 2.6 1.2-2.6 1.2-1.2 2.6-1.2-2.6-2.6-1.2 2.6-1.2zM40 26l.8 1.6 1.6.8-1.6.8-.8 1.6-.8-1.6-1.6-.8 1.6-.8z',
};

/** Theme icons for the theme buttons, 24×24 stroke. */
export const THEME_ICONS: Record<Theme, string> = {
  general: 'M12 3l2.1 6.4L20.5 12l-6.4 2.1L12 21l-2.1-6.9L3.5 12l6.4-2.6z',
  love: 'M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z',
  career: 'M4 8.5h16v11H4zM9 8.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v2.5M4 13.5h16',
  friendship: 'M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM15.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19.5c.5-3.5 2.7-5.5 5.5-5.5s5 2 5.5 5.5M11.5 15c.9-.7 2.4-1 4-1 2.8 0 5 2 5.5 5.5',
  growth: 'M12 21v-9M12 14c-4 0-6.5-2.5-6.5-6.5 4 0 6.5 2.5 6.5 6.5zM12 11.5c0-4 2.5-6.5 6.5-6.5 0 4-2.5 6.5-6.5 6.5z',
};

export const isTheme = (x: string): x is Theme => (THEMES as readonly string[]).includes(x);
export const isCard = (x: string): x is Card => (CARDS as readonly string[]).includes(x);
