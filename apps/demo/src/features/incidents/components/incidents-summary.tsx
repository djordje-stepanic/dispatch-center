import { observer } from 'mobx-react-lite';
import { useTranslation } from 'react-i18next';
import type { IncidentsStore } from '../store/incidents-store';
import styles from './incidents-summary.module.css';

export const IncidentsSummary = observer(function IncidentsSummary({
  store,
}: {
  store: IncidentsStore;
}) {
  const { t } = useTranslation();

  const text =
    store.status === 'ready'
      ? t('incidents.count', { count: store.incidents.length })
      : store.status === 'error'
        ? t('incidents.loadError')
        : t('incidents.loading');

  // A status region, so screen readers hear when loading is done.
  return (
    <p className={styles.summary} role="status">
      {text}
    </p>
  );
});
