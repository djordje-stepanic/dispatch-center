import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { changeLocale, localeNames, locales, useLocale } from '../common/i18n';
import styles from './app.module.css';
import { Dropdown } from './dropdown';
import { LocaleFlag } from './flags';
import { ChevronDownIcon } from './icons';

// Works like a select, but a native one can't show the flags.
export function LanguageMenu() {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const title = t('app.language');

  return (
    <Dropdown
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
    >
      <fieldset className={styles.dropdownGroup}>
        <legend>{title}</legend>
        {locales.map((option) => (
          <label key={option} className={styles.dropdownOption}>
            <input
              type="radio"
              name={`${id}-locale`}
              checked={option === locale}
              onChange={() => {
                void changeLocale(option);
              }}
            />
            <LocaleFlag locale={option} />
            <span lang={option}>{localeNames[option]}</span>
          </label>
        ))}
      </fieldset>
    </Dropdown>
  );
}
