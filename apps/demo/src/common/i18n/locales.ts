export const locales = ['en', 'sr-Latn'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

// Each language in its own words, so a user can find theirs whatever is on screen.
export const localeNames: Record<Locale, string> = {
  en: 'English',
  'sr-Latn': 'Srpski',
};

export function toLocale(value: string): Locale {
  return locales.find((locale) => locale.toLowerCase() === value.toLowerCase()) ?? defaultLocale;
}
