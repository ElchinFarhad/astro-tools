import { marked } from 'marked';
import { site } from '../config/site';
import { pathFor, ROUTES, type RouteId } from '../i18n/routes';
import type { Locale } from '../i18n/locales';

const FILES = import.meta.glob<string>('../content/*/*.md', { query: '?raw', import: 'default', eager: true });

/**
 * Renders src/content/<locale>/<name>.md at build time.
 * Placeholders: {{siteName}}, {{controllerName}}, {{controllerCountry}}, {{contactEmail}}, {{path:<routeId>}}.
 */
export function renderContent(locale: Locale, name: string): string {
  const raw = FILES[`../content/${locale}/${name}.md`];
  if (raw === undefined) throw new Error(`Missing content file ${locale}/${name}.md`);
  const vars: Record<string, string> = {
    siteName: site.name,
    controllerName: site.controllerName,
    controllerCountry: site.controllerCountry,
    contactEmail: site.contactEmail,
  };
  const filled = raw.replace(/\{\{(\w+)(?::(\w+))?\}\}/g, (m, key: string, arg?: string) => {
    if (key === 'path' && arg && arg in ROUTES) return pathFor(arg as RouteId, locale);
    if (key in vars) return vars[key];
    throw new Error(`Unknown placeholder ${m} in ${locale}/${name}.md`);
  });
  return marked.parse(filled, { async: false });
}
