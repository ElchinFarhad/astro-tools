import { fmt, type Dict } from '../i18n';

/** The site's tools/sections, in home-page order (what visitors look for most comes first), with their menu group and line icons (24×24, stroke). */
export const TOOLS = [
  {
    route: 'today', group: 'daily',
    icon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/><path d="M17 3.5v3M15.5 5h3M20.5 8.5v2M19.5 9.5h2"/>',
    title: (t: Dict) => t.today.h1, card: (t: Dict) => t.home.todayCard,
  },
  {
    route: 'signFinder', group: 'find',
    icon: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><circle cx="15.5" cy="15" r="2" fill="currentColor"/>',
    title: (t: Dict) => t.signFinder.h1, card: (t: Dict) => t.home.signFinderCard,
  },
  {
    route: 'compatibility', group: 'signs',
    icon: '<circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/>',
    title: (t: Dict) => t.compat.h1, card: (t: Dict) => t.home.compatCard,
  },
  {
    route: 'rising', group: 'find',
    icon: '<path d="M2 17h20M6 17a6 6 0 0 1 12 0M12 4.5v3M5.3 7.8l2.1 2.1M18.7 7.8l-2.1 2.1M6 20.5h12"/>',
    title: (t: Dict) => t.rising.h1, card: (t: Dict) => t.home.risingCard,
  },
  {
    route: 'signs', group: 'signs',
    icon: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5.5"/><path d="M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22M4.9 4.9l3.2 3.2M15.9 15.9l3.2 3.2M4.9 19.1l3.2-3.2M15.9 8.1l3.2-3.2"/>',
    title: (t: Dict) => t.signsIndex.h1, card: (t: Dict) => t.home.signsCard,
  },
  {
    route: 'profile', group: 'find',
    icon: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="6.8" r="2"/><path d="M17 15.2a2.2 2.2 0 1 1-1.2-4 3 3 0 0 0 1.2 4z"/><path d="M5.5 15.5h5M8 13v5"/>',
    title: (t: Dict) => t.profile.h1, card: (t: Dict) => t.home.profileCard,
  },
  {
    route: 'calendar-2027', group: 'daily',
    icon: '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4.6" transform="rotate(-28 12 12)"/><circle cx="20" cy="7.6" r="1.4" fill="currentColor"/><path d="M4.5 19.5h4M6.5 17.5v4"/>',
    title: (t: Dict) => fmt(t.calendar.h1, { year: 2027 }), card: (t: Dict) => t.calendar.card,
  },
  {
    route: 'oracle', group: 'daily',
    icon: '<rect x="5" y="3" width="11" height="16" rx="1.5" transform="rotate(-8 10.5 11)"/><rect x="8.5" y="4.5" width="11" height="16" rx="1.5"/><path d="M14 9.2l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z"/>',
    title: (t: Dict) => t.oracle.h1, card: (t: Dict) => t.home.oracleCard,
  },
  {
    route: 'chineseZodiac', group: 'find',
    icon: '<circle cx="12" cy="12" r="10"/><path d="M12 2a5 5 0 0 1 0 10 5 5 0 0 0 0 10"/><circle cx="12" cy="7" r="1.2" fill="currentColor"/><circle cx="12" cy="17" r="1.2"/>',
    title: (t: Dict) => t.chineseZodiac.h1, card: (t: Dict) => t.home.chineseCard,
  },
] as const;

export type ToolRoute = (typeof TOOLS)[number]['route'];
export const isTool = (r: string): r is ToolRoute => TOOLS.some((x) => x.route === r);

/** The site's sections, as the menu and the footer group them. */
export const TOOL_GROUPS = [
  { id: 'find', label: (t: Dict) => t.nav.groupFind },
  { id: 'signs', label: (t: Dict) => t.nav.groupSigns },
  { id: 'daily', label: (t: Dict) => t.nav.groupDaily },
] as const;
export const toolsIn = (group: (typeof TOOL_GROUPS)[number]['id']) => TOOLS.filter((x) => x.group === group);
