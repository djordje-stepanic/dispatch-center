import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { brands, type Brand } from '../common/brands';
import styles from './app.module.css';
import { Dropdown } from './dropdown';
import { SettingsIcon } from './icons';

interface DemoSettingsProps {
  brand: Brand;
  onBrandChange: (brand: Brand) => void;
}

// Only for the demo: a real deployment gets its brand from config.json.
export function DemoSettings({ brand, onBrandChange }: DemoSettingsProps) {
  const { t } = useTranslation();
  const id = useId();

  return (
    <Dropdown label={t('app.settings.label')} trigger={<SettingsIcon />} iconOnly>
      <fieldset className={styles.dropdownGroup} aria-describedby={`${id}-brand-hint`}>
        <legend>{t('app.settings.brand')}</legend>
        {brands.map((option) => (
          <label key={option.id} className={styles.dropdownOption}>
            <input
              type="radio"
              name={`${id}-brand`}
              checked={option.id === brand.id}
              onChange={() => {
                onBrandChange(option);
              }}
            />
            {option.name}
          </label>
        ))}
        <p id={`${id}-brand-hint`} className={styles.dropdownHint}>
          {t('app.settings.brandHint')}
        </p>
      </fieldset>
    </Dropdown>
  );
}
