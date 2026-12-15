import type { Locale } from '@/config/app';
import {
  DEFAULT_LOCALE,
  DICTIONARIES,
  LOCALES,
  LOCALE_LABELS,
  en,
  type TranslationKey,
} from './dictionaries';

export { DEFAULT_LOCALE, LOCALES, LOCALE_LABELS };
export type { TranslationKey };

export type TranslationVars = Record<string, string | number>;

function interpolate(template: string, vars?: TranslationVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

/**
 * Resolve a key for a locale. Missing translations fall back to English, and a
 * missing English key falls back to the key itself, so the UI never renders
 * "undefined".
 */
export function translate(locale: Locale, key: TranslationKey, vars?: TranslationVars): string {
  const value = DICTIONARIES[locale]?.[key] ?? en[key] ?? key;
  return interpolate(value, vars);
}

export type Translator = (key: TranslationKey, vars?: TranslationVars) => string;

export function createTranslator(locale: Locale): Translator {
  return (key, vars) => translate(locale, key, vars);
}

export function isLocale(value: string | null | undefined): value is Locale {
  return value === 'en' || value === 'hi' || value === 'bn';
}
