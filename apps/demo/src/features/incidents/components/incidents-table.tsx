import { DataGrid } from '@dispatch-center/ui';
import { observer } from 'mobx-react-lite';
import { useTranslation } from 'react-i18next';
import { useDataGridLabels, useLocale } from '../../../common/i18n';
import type { Incident } from '../model/incident';
import type { IncidentsStore } from '../store/incidents-store';
import styles from './incidents-table.module.css';
import { useIncidentColumns } from './use-incident-columns';

const getIncidentId = (incident: Incident) => incident.id;
const newestFirst = { columnId: 'time', direction: 'descending' } as const;

export const IncidentsTable = observer(function IncidentsTable({
  store,
}: {
  store: IncidentsStore;
}) {
  const { t } = useTranslation();
  const labels = useDataGridLabels();
  const locale = useLocale();
  const columns = useIncidentColumns(store.timeZone);

  return (
    <DataGrid
      className={styles.table}
      rows={store.incidents}
      columns={columns}
      getRowId={getIncidentId}
      label={t('incidents.title')}
      labels={labels}
      locale={locale}
      defaultSort={newestFirst}
      status={store.status === 'idle' ? 'loading' : store.status}
      onRetry={() => void store.load()}
    />
  );
});
