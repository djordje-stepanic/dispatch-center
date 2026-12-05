import { useDeferredValue, useId, useState } from 'react';
import { Button } from '../button/button';
import { ArrowUpIcon, SortIcon } from '../icons';
import { Toolbar } from './toolbar';
import { paginate } from './paginate';
import { Pagination } from './pagination';
import { filterRows, sortRows, type FilterValues } from './rows';
import type { DataGridColumn, DataGridLabels, DataGridStatus, SortState } from './types';
import styles from './data-grid.module.css';

export interface DataGridProps<T> {
  rows: readonly T[];
  columns: readonly DataGridColumn<T>[];
  getRowId: (row: T) => string;
  /** Accessible name of the table. */
  label: string;
  labels: DataGridLabels;
  pageSizes?: readonly number[];
  /** Should be one of pageSizes. */
  defaultPageSize?: number;
  defaultSort?: SortState;
  /** For sorting text by the rules of the language. */
  locale?: string;
  /** The data comes from the app, so the app says when it is loading or failed. */
  status?: DataGridStatus;
  /** Shows a "Try again" button when loading failed. */
  onRetry?: (() => void) | undefined;
  className?: string | undefined;
}

const defaultPageSizes = [25, 50, 100];
const defaultColumnWidth = '10rem';
// Different widths per cell, so the placeholder looks like text and not like a grid of bars.
const skeletonWidths = ['72%', '48%', '86%', '60%', '78%', '54%', '66%'];
const skeletonRows = Array.from({ length: 12 }, (_, index) => index);

export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  label,
  labels,
  pageSizes = defaultPageSizes,
  defaultPageSize = 50,
  defaultSort,
  locale = 'en',
  status = 'ready',
  onRetry,
  className,
}: DataGridProps<T>) {
  const captionId = useId();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sort, setSort] = useState(defaultSort);
  const [filters, setFilters] = useState<FilterValues>({});
  const [hidden, setHidden] = useState<ReadonlySet<string>>(
    () => new Set(columns.filter((column) => column.hidden).map((column) => column.id)),
  );
  // Typing updates the field right away; the 100k rows are filtered when React has time.
  const deferredFilters = useDeferredValue(filters);

  const visibleColumns = columns.filter((column) => !hidden.has(column.id));
  const sortColumn = columns.find((column) => column.id === sort?.columnId);
  // Filter first, so there are fewer rows to sort.
  const filtered = filterRows(rows, columns, deferredFilters);
  const sorted =
    sort && sortColumn ? sortRows(filtered, sortColumn, sort.direction, locale) : filtered;
  const pageWindow = paginate(sorted.length, page, pageSize);
  // Only one page is rendered, so 100k rows cost the same as 50.
  const pageRows = sorted.slice(pageWindow.start, pageWindow.end);
  const hasFilters = Object.values(filters).some(Boolean);
  const view = status === 'ready' ? (sorted.length > 0 ? 'rows' : 'empty') : status;
  const rangeText =
    status === 'loading'
      ? labels.loading
      : status === 'error'
        ? ''
        : labels.range(
            sorted.length === 0 ? 0 : pageWindow.start + 1,
            pageWindow.end,
            sorted.length,
          );

  function changeFilter(columnId: string, value: string) {
    setFilters({ ...filters, [columnId]: value });
    setPage(0);
  }

  function clearFilters() {
    setFilters({});
    setPage(0);
  }

  function toggleColumn(columnId: string) {
    const next = new Set(hidden);
    if (next.delete(columnId)) {
      setHidden(next);
      return;
    }
    next.add(columnId);
    setHidden(next);
    // A hidden column must not keep filtering the rows without anyone seeing why.
    if (filters[columnId]) {
      changeFilter(columnId, '');
    }
  }

  function toggleSort(columnId: string) {
    const direction =
      sort?.columnId === columnId && sort.direction === 'ascending' ? 'descending' : 'ascending';
    setSort({ columnId, direction });
    setPage(0);
  }

  function changePageSize(size: number) {
    // Keep the first visible row on screen.
    setPage(Math.floor(pageWindow.start / size));
    setPageSize(size);
  }

  return (
    <div className={[styles.grid, className].filter(Boolean).join(' ')}>
      <Toolbar
        columns={columns}
        hidden={hidden}
        filters={filters}
        labels={labels}
        onFilterChange={changeFilter}
        onClearFilters={clearFilters}
        onToggleColumn={toggleColumn}
      />
      {/* Focusable, so keyboard users can scroll a table wider than the screen. */}
      <div
        className={styles.scroll}
        role="region"
        aria-labelledby={captionId}
        tabIndex={0}
        // Dim the old rows while new filter results are on the way.
        data-stale={filters !== deferredFilters || undefined}
      >
        <table className={styles.table} aria-busy={status === 'loading' || undefined}>
          <caption id={captionId} className={styles.caption}>
            {label}
          </caption>
          <colgroup>
            {visibleColumns.map((column) => (
              <col key={column.id} style={{ width: column.width ?? defaultColumnWidth }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {visibleColumns.map((column) => {
                const direction = sort?.columnId === column.id ? sort.direction : undefined;
                return (
                  <th key={column.id} scope="col" data-align={column.align} aria-sort={direction}>
                    {column.sortable === false ? (
                      column.label
                    ) : (
                      <button
                        type="button"
                        className={styles.sortButton}
                        onClick={() => toggleSort(column.id)}
                      >
                        {column.label}
                        {/* One arrow that turns around, so the change is easy to follow. */}
                        {direction ? <ArrowUpIcon /> : <SortIcon />}
                      </button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          {/* The key starts the fade-in again only when the view changes, not on every page. */}
          <tbody
            key={view}
            className={styles.body}
            data-view={view}
            aria-hidden={view === 'loading' || undefined}
          >
            {view === 'rows' &&
              pageRows.map((row) => (
                <tr key={getRowId(row)}>
                  {visibleColumns.map((column) => (
                    <td key={column.id} data-align={column.align}>
                      {column.cell ? column.cell(row) : column.accessor(row)}
                    </td>
                  ))}
                </tr>
              ))}
            {view === 'loading' &&
              skeletonRows.map((rowIndex) => (
                <tr key={rowIndex}>
                  {visibleColumns.map((column, columnIndex) => (
                    <td key={column.id} data-align={column.align}>
                      <span
                        className={styles.skeleton}
                        style={{
                          width:
                            skeletonWidths[(rowIndex + columnIndex * 3) % skeletonWidths.length],
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            {(view === 'empty' || view === 'error') && (
              <tr className={styles.message}>
                <td colSpan={visibleColumns.length}>
                  <div className={styles.messageContent}>
                    {view === 'error' ? (
                      <>
                        <p role="alert">{labels.loadError}</p>
                        {onRetry && <Button onClick={onRetry}>{labels.retry}</Button>}
                      </>
                    ) : (
                      <>
                        <p>{hasFilters ? labels.noResults : labels.noRows}</p>
                        {hasFilters && (
                          <Button onClick={clearFilters}>{labels.clearFilters}</Button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        pageWindow={pageWindow}
        rangeText={rangeText}
        pageSize={pageSize}
        pageSizes={pageSizes}
        labels={labels}
        onPageChange={setPage}
        onPageSizeChange={changePageSize}
      />
    </div>
  );
}
