export const locales = ['en', 'sr-Latn'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

export function toLocale(value: string): Locale {
  return locales.find((locale) => locale.toLowerCase() === value.toLowerCase()) ?? defaultLocale;
}
