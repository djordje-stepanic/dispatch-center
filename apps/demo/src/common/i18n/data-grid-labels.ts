import type { DataGridLabels } from '@dispatch-center/ui';
import { useTranslation } from 'react-i18next';

// The grid's texts in the current language. Shared by every table in the app.
export function useDataGridLabels(): DataGridLabels {
  const { t } = useTranslation();

  return {
    rowsPerPage: t('grid.rowsPerPage'),
    range: (first, last, total) => t('grid.range', { first, last, total }),
    firstPage: t('grid.firstPage'),
    previousPage: t('grid.previousPage'),
    nextPage: t('grid.nextPage'),
    lastPage: t('grid.lastPage'),
    page: t('grid.page'),
    pageCount: (total) => t('grid.pageCount', { total }),
    filters: t('grid.filters'),
    all: t('grid.all'),
    clearFilters: t('grid.clearFilters'),
    filterToggle: (active) =>
      active > 0 ? t('grid.activeFilters', { active }) : t('grid.filters'),
    columns: t('grid.columns'),
    loading: t('grid.loading'),
    loadError: t('grid.loadError'),
    retry: t('grid.retry'),
    noRows: t('grid.noRows'),
    noResults: t('grid.noResults'),
  };
}
