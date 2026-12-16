import { Button } from '@dispatch-center/ui';
import { useState } from 'react';
import { flushSync } from 'react-dom';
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

    function apply() {
      // flushSync: the icon must change inside the transition, together with the colors.
      flushSync(() => setScheme(next));
      applyColorScheme(next);
      saveColorScheme(next);
    }

    // Cross-fade in Chrome and Safari 18+. Older browsers, and users who turned motion off,
    // get the new colors at once.
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if ('startViewTransition' in document && !reduceMotion) {
      document.startViewTransition(apply);
    } else {
      apply();
    }
  }

  return (
    <Button variant="ghost" iconOnly aria-label={label} title={label} onClick={toggle}>
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
