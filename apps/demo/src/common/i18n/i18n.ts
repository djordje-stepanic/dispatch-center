import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { readSetting, saveSetting } from '../storage';
import en from './en.json';
import { defaultLocale, toLocale, type Locale } from './locales';
import srLatn from './sr-Latn.json';

// Fails the type check if a key is missing in Serbian.
const sr: typeof en = srLatn;

// One per language, so a new one can't be left without its translations.
const resources: Record<Locale, { translation: typeof en }> = {
  en: { translation: en },
  'sr-Latn': { translation: sr },
};

export async function initI18n(locale: Locale) {
  i18next.on('languageChanged', (language) => {
    document.documentElement.lang = language;
  });

  await i18next.use(initReactI18next).init({
    resources,
    lng: locale,
    fallbackLng: defaultLocale,
    // React already escapes text.
    interpolation: { escapeValue: false },
  });
}

const storageKey = 'dc-locale';

// The user's choice wins over the language in the config.
export function savedLocale(): Locale | null {
  const saved = readSetting(storageKey);

  return saved === null ? null : toLocale(saved);
}

export async function changeLocale(locale: Locale) {
  saveSetting(storageKey, locale);
  await i18next.changeLanguage(locale);
}

export function useLocale(): Locale {
  const { i18n } = useTranslation();

  return toLocale(i18n.language);
}
