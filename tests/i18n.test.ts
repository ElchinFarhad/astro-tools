import { expect, it } from 'vitest';
import { checkI18n } from '../src/i18n/check';
import { LOCALES } from '../src/i18n/locales';
import { ROUTES } from '../src/i18n/routes';

it('every locale has every translation key and content file', () => {
  expect(checkI18n(new URL('../', import.meta.url), LOCALES)).toEqual([]);
});

it('every route has a unique slug per locale', () => {
  for (const l of LOCALES) {
    const slugs = Object.values(ROUTES).map((r) => r[l]);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]*(\/[a-z0-9-]+)?$/);
  }
});
