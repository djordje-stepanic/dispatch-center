import { useTranslation } from 'react-i18next';
import { changeLocale, localeNames, locales, useLocale } from '../common/i18n';
import styles from './app.module.css';
import { LocaleFlag } from './flags';
import { ChevronDownIcon } from './icons';
import { SelectMenu } from './select-menu';

// Works like a select, but a native one can't show the flags.
export function LanguageMenu() {
  const { t } = useTranslation();
  const locale = useLocale();
  const title = t('app.language');

  return (
    <SelectMenu
      label={`${title}: ${localeNames[locale]}`}
      trigger={
        <>
          <LocaleFlag locale={locale} />
          <span className={styles.languageName} lang={locale}>
            {localeNames[locale]}
          </span>
          <ChevronDownIcon />
        </>
      }
      title={title}
      options={locales.map((option) => ({
        value: option,
        lang: option,
        content: (
          <>
            <LocaleFlag locale={option} />
            {localeNames[option]}
          </>
        ),
      }))}
      value={locale}
      onChange={(option) => {
        void changeLocale(option);
      }}
    />
  );
}
