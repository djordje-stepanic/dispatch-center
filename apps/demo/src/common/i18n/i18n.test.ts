import i18next from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import { initI18n } from './i18n';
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
});

describe('toLocale', () => {
  it('accepts supported locales and falls back to English', () => {
    expect(toLocale('sr-latn')).toBe('sr-Latn');
    expect(toLocale('de')).toBe('en');
  });
});
