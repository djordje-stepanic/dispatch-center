import { Button } from '@dispatch-center/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { applyColorScheme, readColorScheme, saveColorScheme } from '../common/theme';
import { MoonIcon, SunIcon } from './icons';

export function ThemeSwitch() {
  const { t } = useTranslation();
  const [scheme, setScheme] = useState(readColorScheme);
  const isDark = scheme === 'dark';
  const label = isDark ? t('app.theme.useLight') : t('app.theme.useDark');

  function toggle() {
    const next = isDark ? 'light' : 'dark';
    applyColorScheme(next);
    saveColorScheme(next);
    setScheme(next);
  }

  return (
    <Button variant="ghost" iconOnly aria-label={label} title={label} onClick={toggle}>
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
