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

  // Not a live region: the grid already announces loading, errors and the row count.
  return <p className={styles.summary}>{text}</p>;
});
