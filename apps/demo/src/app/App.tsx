import { useTranslation } from 'react-i18next';
import type { Brand } from '../brands';
import { useLocale } from '../common/i18n';
import styles from './app.module.css';
import { Logo } from './logo';

export function App({ brand }: { brand: Brand }) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <>
      <a className={styles.skipLink} href="#main">
        {t('app.skipToContent')}
      </a>
      <header className={styles.header}>
        <span className={styles.logo}>
          <Logo />
        </span>
        <div>
          <h1 className={styles.title}>{brand.name}</h1>
          <p className={styles.tagline}>{brand.tagline[locale]}</p>
        </div>
      </header>
      {/* tabIndex so the skip link moves focus here, not just the scroll position. */}
      <main className={styles.main} id="main" tabIndex={-1} />
    </>
  );
}
