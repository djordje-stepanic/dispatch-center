import { useId, useState } from 'react';
import { paginate } from './paginate';
import { Pagination } from './pagination';
import type { DataGridColumn, DataGridLabels } from './types';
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
  className?: string | undefined;
}

const defaultPageSizes = [25, 50, 100];

export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  label,
  labels,
  pageSizes = defaultPageSizes,
  defaultPageSize = 50,
  className,
}: DataGridProps<T>) {
  const captionId = useId();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const visibleColumns = columns.filter((column) => !column.hidden);
  const pageWindow = paginate(rows.length, page, pageSize);
  // Only one page is rendered, so 100k rows cost the same as 50.
  const pageRows = rows.slice(pageWindow.start, pageWindow.end);

  function changePageSize(size: number) {
    // Keep the first visible row on screen.
    setPage(Math.floor(pageWindow.start / size));
    setPageSize(size);
  }

  return (
    <div className={[styles.grid, className].filter(Boolean).join(' ')}>
      {/* Focusable, so keyboard users can scroll a table wider than the screen. */}
      <div className={styles.scroll} role="region" aria-labelledby={captionId} tabIndex={0}>
        <table className={styles.table}>
          <caption id={captionId} className={styles.caption}>
            {label}
          </caption>
          <colgroup>
            {visibleColumns.map((column) => (
              <col key={column.id} style={column.width ? { width: column.width } : undefined} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {visibleColumns.map((column) => (
                <th key={column.id} scope="col" data-align={column.align}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={getRowId(row)}>
                {visibleColumns.map((column) => (
                  <td key={column.id} data-align={column.align}>
                    {column.cell ? column.cell(row) : column.accessor(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        pageWindow={pageWindow}
        total={rows.length}
        pageSize={pageSize}
        pageSizes={pageSizes}
        labels={labels}
        onPageChange={setPage}
        onPageSizeChange={changePageSize}
      />
    </div>
  );
}
