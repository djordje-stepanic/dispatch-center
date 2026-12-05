import { DataGrid } from '@dispatch-center/ui';
import { observer } from 'mobx-react-lite';
import { useTranslation } from 'react-i18next';
import { useDataGridLabels, useLocale } from '../../../common/i18n';
import type { IncidentsStore } from '../store/incidents-store';
import styles from './incidents-table.module.css';
import { useIncidentEditor } from './incident-editor';
import { useIncidentColumns } from './use-incident-columns';

const newestFirst = { columnId: 'time', direction: 'descending' } as const;

export const IncidentsTable = observer(function IncidentsTable({
  store,
}: {
  store: IncidentsStore;
}) {
  const { t } = useTranslation();
  const labels = useDataGridLabels();
  const locale = useLocale();
  const editor = useIncidentEditor();
  const columns = useIncidentColumns(store.timeZone, editor.edit);

  return (
    <DataGrid
      className={styles.table}
      rows={store.incidents}
      columns={columns}
      label={t('incidents.title')}
      labels={labels}
      locale={locale}
      defaultSort={newestFirst}
      status={store.status === 'idle' ? 'loading' : store.status}
      onRetry={() => void store.load()}
    />
  );
});
