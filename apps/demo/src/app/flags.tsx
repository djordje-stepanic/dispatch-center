import { useId, type ReactNode } from 'react';
import type { Locale } from '../common/i18n';
import styles from './app.module.css';

// Next to the language name, never instead of it: a flag stands for a country, not a
// language, so the name is what screen readers hear. SVG, because Windows shows flag
// emoji as two letters. Both in a 4:3 box, cropped to the middle.
export function LocaleFlag({ locale }: { locale: Locale }) {
  const { viewBox, Flag } = flags[locale];

  return (
    <svg
      className={styles.flag}
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <Flag />
    </svg>
  );
}

function UnitedKingdom() {
  // Each flag on the page needs its own clip path id.
  const id = useId();

  return (
    <>
      <clipPath id={id}>
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <path d="M0 0v30h60V0z" fill="#012169" />
      <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
      <path d="M0 0l60 30m0-30L0 30" clipPath={`url(#${id})`} stroke="#c8102e" strokeWidth="4" />
      <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#c8102e" strokeWidth="6" />
    </>
  );
}

// The civil flag, without the coat of arms, which is too detailed at this size.
function Serbia() {
  return (
    <>
      <rect width="3" height="2" fill="#fff" />
      <rect width="3" height="1.3333" fill="#0c4076" />
      <rect width="3" height="0.6667" fill="#c6363c" />
    </>
  );
}

// One per language: the type check fails if a new language has no flag.
const flags: Record<Locale, { viewBox: string; Flag: () => ReactNode }> = {
  en: { viewBox: '0 0 60 30', Flag: UnitedKingdom },
  'sr-Latn': { viewBox: '0 0 3 2', Flag: Serbia },
};
