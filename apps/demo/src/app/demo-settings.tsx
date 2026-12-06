import { useTranslation } from 'react-i18next';
import { brands, findBrand, type Brand } from '../common/brands';
import { SettingsIcon } from './icons';
import { SelectMenu } from './select-menu';

interface DemoSettingsProps {
  brand: Brand;
  onBrandChange: (brand: Brand) => void;
}

// Only for the demo: a real deployment gets its brand from config.json.
export function DemoSettings({ brand, onBrandChange }: DemoSettingsProps) {
  const { t } = useTranslation();

  return (
    <SelectMenu
      label={t('app.settings.label')}
      trigger={<SettingsIcon />}
      iconOnly
      title={t('app.settings.brand')}
      hint={t('app.settings.brandHint')}
      options={brands.map((option) => ({ value: option.id, content: option.name }))}
      value={brand.id}
      onChange={(id) => {
        onBrandChange(findBrand(id));
      }}
    />
  );
}
