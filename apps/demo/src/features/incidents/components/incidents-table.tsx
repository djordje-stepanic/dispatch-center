import { DataGrid, type DataGridView } from '@dispatch-center/ui';
import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDataGridLabels, useLocale } from '../../../common/i18n';
import { readTableView, writeTableView, type TableUrlOptions } from '../model/table-url';
import type { IncidentsStore } from '../store/incidents-store';
import styles from './incidents-table.module.css';
import { useIncidentEditor } from './incident-editor';
import { useIncidentColumns } from './use-incident-columns';

const newestFirst = { columnId: 'time', direction: 'descending' } as const;
const pageSizes = [25, 50, 100];
const defaultPageSize = 50;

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
  const urlOptions: TableUrlOptions = {
    sortable: columns.filter((column) => column.sortable !== false).map((column) => column.id),
    filterable: columns.filter((column) => column.filter).map((column) => column.id),
    pageSizes,
    defaultSort: newestFirst,
    defaultPageSize,
  };
  // The table opens with what the URL asks for, and the URL follows the table.
  const [view, setView] = useState<DataGridView>(() =>
    readTableView(window.location.search, urlOptions),
  );

  const urlTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A table that is gone doesn't write the URL any more.
  useEffect(() => () => clearTimeout(urlTimer.current), []);

  function changeView(next: DataGridView) {
    setView(next);
    // After a short pause, not on every key while a filter is typed. replaceState keeps the
    // back button for pages, and Safari stops it after about 100 calls in 10 seconds.
    clearTimeout(urlTimer.current);
    urlTimer.current = setTimeout(() => {
      const { pathname, search, hash } = window.location;
      const query = writeTableView(search, next, urlOptions);

      if (query !== search) {
        window.history.replaceState(window.history.state, '', `${pathname}${query}${hash}`);
      }
    }, 300);
  }

  return (
    <DataGrid
      className={styles.table}
      rows={store.incidents}
      columns={columns}
      label={t('incidents.title')}
      labels={labels}
      locale={locale}
      pageSizes={pageSizes}
      view={view}
      onViewChange={changeView}
      status={store.status === 'idle' ? 'loading' : store.status}
      onRetry={() => void store.load()}
    />
  );
});
