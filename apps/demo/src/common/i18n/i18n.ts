import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import en from './en.json';
import { defaultLocale, toLocale, type Locale } from './locales';
import srLatn from './sr-Latn.json';

// Fails the type check if a key is missing in Serbian.
const sr: typeof en = srLatn;

const resources = {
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

export function useLocale(): Locale {
  const { i18n } = useTranslation();
  return toLocale(i18n.language);
}
