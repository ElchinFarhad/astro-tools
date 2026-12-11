import type { Dict } from '../i18n';

/** The site's six tools/sections, in home-page order, with their line icons (24×24, stroke). */
export const TOOLS = [
  {
    route: 'signs',
    icon: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5.5"/><path d="M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22M4.9 4.9l3.2 3.2M15.9 15.9l3.2 3.2M4.9 19.1l3.2-3.2M15.9 8.1l3.2-3.2"/>',
    title: (t: Dict) => t.signsIndex.h1, card: (t: Dict) => t.home.signsCard,
  },
  {
    route: 'today',
    icon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/><path d="M17 3.5v3M15.5 5h3M20.5 8.5v2M19.5 9.5h2"/>',
    title: (t: Dict) => t.today.h1, card: (t: Dict) => t.home.todayCard,
  },
  {
    route: 'compatibility',
    icon: '<circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/>',
    title: (t: Dict) => t.compat.h1, card: (t: Dict) => t.home.compatCard,
  },
  {
    route: 'signFinder',
    icon: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><circle cx="15.5" cy="15" r="2" fill="currentColor"/>',
    title: (t: Dict) => t.signFinder.h1, card: (t: Dict) => t.home.signFinderCard,
  },
  {
    route: 'rising',
    icon: '<path d="M2 17h20M6 17a6 6 0 0 1 12 0M12 4.5v3M5.3 7.8l2.1 2.1M18.7 7.8l-2.1 2.1M6 20.5h12"/>',
    title: (t: Dict) => t.rising.h1, card: (t: Dict) => t.home.risingCard,
  },
  {
    route: 'chineseZodiac',
    icon: '<circle cx="12" cy="12" r="10"/><path d="M12 2a5 5 0 0 1 0 10 5 5 0 0 0 0 10"/><circle cx="12" cy="7" r="1.2" fill="currentColor"/><circle cx="12" cy="17" r="1.2"/>',
    title: (t: Dict) => t.chineseZodiac.h1, card: (t: Dict) => t.home.chineseCard,
  },
] as const;

export type ToolRoute = (typeof TOOLS)[number]['route'];
export const isTool = (r: string): r is ToolRoute => TOOLS.some((x) => x.route === r);
