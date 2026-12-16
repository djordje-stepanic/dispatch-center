import { useMemo } from 'react';
import { filterRows, sortRows } from './rows';
import type { DataGridColumn, FilterValues, SortState } from './types';

/*
 * The rows the grid shows, before paging. Each step has its own memo, so paging only slices
 * and a key press only filters: sorting 100k rows (about 90 ms) runs again only when the rows,
 * the sort column or the language change. In one component the compiler would put both steps
 * and the page into one memo, and every change would sort again.
 */
export function useViewRows<T>(
  rows: readonly T[],
  columns: readonly DataGridColumn<T>[],
  sort: SortState | undefined,
  filters: FilterValues,
  locale: string,
): readonly T[] {
  const sortColumn = sort ? columns.find((column) => column.id === sort.columnId) : undefined;
  const direction = sort?.direction;
  const sorted = useMemo(
    () => (sortColumn && direction ? sortRows(rows, sortColumn, direction, locale) : rows),
    [rows, sortColumn, direction, locale],
  );

  return useMemo(() => filterRows(sorted, columns, filters), [sorted, columns, filters]);
}
