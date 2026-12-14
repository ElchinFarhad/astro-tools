/** Supported locales. To add one: append here, add src/i18n/<code>.json, slugs in routes.ts, content in src/content/<code>/. */
export const LOCALES = ['en', 'it', 'tr', 'az', 'ru'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_META: Record<Locale, { name: string; htmlLang: string; ogLocale: string; intl: string }> = {
  en: { name: 'English', htmlLang: 'en', ogLocale: 'en_US', intl: 'en-GB' },
  it: { name: 'Italiano', htmlLang: 'it', ogLocale: 'it_IT', intl: 'it-IT' },
  tr: { name: 'Türkçe', htmlLang: 'tr', ogLocale: 'tr_TR', intl: 'tr-TR' },
  az: { name: 'Azərbaycanca', htmlLang: 'az', ogLocale: 'az_AZ', intl: 'az-Latn-AZ' },
  ru: { name: 'Русский', htmlLang: 'ru', ogLocale: 'ru_RU', intl: 'ru-RU' },
};

export const isLocale = (s: string): s is Locale => (LOCALES as readonly string[]).includes(s);
