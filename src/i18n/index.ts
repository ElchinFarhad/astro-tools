import en from './en.json';
import az from './az.json';
import it from './it.json';
import tr from './tr.json';
import ru from './ru.json';
import type { Locale } from './locales';

export type Dict = typeof en;
// The build-time check (scripts/check-i18n.ts) guarantees the other languages have exactly the shape of en.
const DICTS: Record<Locale, Dict> = { en, it: it as Dict, tr: tr as Dict, az: az as Dict, ru: ru as Dict };

export function dict(locale: Locale): Dict {
  return DICTS[locale];
}

/** Replaces {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export * from './locales';
export * from './routes';
