import { useTranslation } from 'react-i18next';
import type { Brand } from '../common/brands';
import { useLocale } from '../common/i18n';
import {
  IncidentEditor,
  IncidentsSummary,
  IncidentsTable,
  IncidentsTimeline,
  NewIncidentButton,
  type IncidentsStore,
} from '../features/incidents';
import styles from './app.module.css';
import { ErrorBoundary } from './error-boundary';
import { ExternalLinkIcon } from './icons';
import { Logo } from './logo';
import { ThemeSwitch } from './theme-switch';

const dataSourceUrl = 'https://data.seattle.gov/d/kzjm-xkqj';

interface AppProps {
  brand: Brand;
  incidents: IncidentsStore;
}

export function App({ brand, incidents }: AppProps) {
  const { t } = useTranslation();
  const locale = useLocale();

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href="#main">
        {t('app.skipToContent')}
      </a>
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <span className={styles.mark}>
            <Logo size={18} />
          </span>
          <span className={styles.name}>{brand.name}</span>
          <span className={styles.tagline}>{brand.tagline[locale]}</span>
        </div>
        <div className={styles.actions}>
          {/* New tab, so the app and its state stay where they are. */}
          <a
            className={styles.source}
            href={dataSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${t('app.dataSource')} ${t('app.opensInNewTab')}`}
          >
            {t('app.dataSource')}
            <ExternalLinkIcon />
          </a>
          <ThemeSwitch />
        </div>
      </header>
      {/* tabIndex so the skip link moves focus here, not just the scroll position. */}
      <main className={styles.main} id="main" tabIndex={-1}>
        <ErrorBoundary>
          {/* The header button and the table rows open the same incident panel. */}
          <IncidentEditor store={incidents}>
            <div className={styles.pageHeader}>
              <div className={styles.pageHeading}>
                <h1 className={styles.pageTitle}>{t('incidents.title')}</h1>
                <p className={styles.pageDescription}>{t('incidents.description')}</p>
                <IncidentsSummary store={incidents} />
              </div>
              <NewIncidentButton store={incidents} />
            </div>
            {/* Side by side on a wide screen, the table above the timeline on smaller ones. */}
            <div className={styles.workspace}>
              <IncidentsTable store={incidents} />
              <IncidentsTimeline store={incidents} className={styles.timeline} />
            </div>
          </IncidentEditor>
        </ErrorBoundary>
      </main>
    </div>
  );
}
