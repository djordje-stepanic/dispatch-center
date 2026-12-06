import i18next from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import en from './en.json';
import { changeLocale, initI18n, savedLocale } from './i18n';
import sr from './sr-Latn.json';
import { toLocale } from './locales';

describe('i18n', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  it('uses English plurals and number format', async () => {
    await i18next.changeLanguage('en');

    expect(i18next.t('incidents.count', { count: 1 })).toBe('1 incident');
    expect(i18next.t('incidents.count', { count: 100_000 })).toBe('100,000 incidents');
  });

  it('uses the three Serbian plural forms', async () => {
    await i18next.changeLanguage('sr-Latn');

    expect(i18next.t('incidents.count', { count: 1 })).toBe('1 incident');
    expect(i18next.t('incidents.count', { count: 21 })).toBe('21 incident');
    expect(i18next.t('incidents.count', { count: 3 })).toBe('3 incidenta');
    expect(i18next.t('incidents.count', { count: 5 })).toBe('5 incidenata');
    expect(i18next.t('incidents.count', { count: 100_000 })).toBe('100.000 incidenata');
  });

  it('keeps the lang attribute in sync', async () => {
    await i18next.changeLanguage('sr-Latn');
    expect(document.documentElement.lang).toBe('sr-Latn');

    await i18next.changeLanguage('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('remembers the language the user picks', async () => {
    expect(savedLocale()).toBeNull();

    await changeLocale('sr-Latn');

    expect(i18next.language).toBe('sr-Latn');
    expect(savedLocale()).toBe('sr-Latn');
    await changeLocale('en');
    localStorage.clear();
  });
});

describe('toLocale', () => {
  it('accepts supported locales and falls back to English', () => {
    expect(toLocale('sr-latn')).toBe('sr-Latn');
    expect(toLocale('de')).toBe('en');
  });

  it('has every English text in Serbian too', () => {
    // Plural forms differ (English one/other, Serbian one/few/other), so compare without them.
    const keys = (texts: object, prefix = ''): string[] =>
      Object.entries(texts).flatMap(([key, value]) =>
        typeof value === 'object' && value !== null
          ? keys(value as object, `${prefix}${key}.`)
          : [`${prefix}${key.replace(/_(zero|one|two|few|many|other)$/, '')}`],
      );

    expect(new Set(keys(sr))).toEqual(new Set(keys(en)));
  });
});
