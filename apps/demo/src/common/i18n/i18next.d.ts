import 'i18next';
import type en from './en.json';

// English is the source of truth, so t('...') only accepts keys that exist.
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}
