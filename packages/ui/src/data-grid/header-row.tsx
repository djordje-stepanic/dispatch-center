import { ArrowUpIcon, SortIcon } from '../icons';
import type { DataGridColumn, SortState } from './types';
import styles from './data-grid.module.css';

const defaultColumnWidth = '10rem';

/** Only the first visible column can stay in place, the others scroll under it. */
export function isPinned<T>(columns: readonly DataGridColumn<T>[], index: number) {
  return (index === 0 && columns[0]?.pinned) || undefined;
}

// Shared by the table and its sticky header copy, so both always have the same columns.

export function ColGroup<T>({ columns }: { columns: readonly DataGridColumn<T>[] }) {
  return (
    <colgroup>
      {columns.map((column) => (
        <col key={column.id} style={{ width: column.width ?? defaultColumnWidth }} />
      ))}
    </colgroup>
  );
}

interface HeaderRowProps<T> {
  columns: readonly DataGridColumn<T>[];
  sort: SortState | undefined;
  onSort: (columnId: string) => void;
  /** The sticky copy: its buttons stay out of the tab order. */
  copy?: boolean;
}

export function HeaderRow<T>({ columns, sort, onSort, copy = false }: HeaderRowProps<T>) {
  return (
    <tr>
      {columns.map((column, index) => {
        const direction = sort?.columnId === column.id ? sort.direction : undefined;
        return (
          <th
            key={column.id}
            scope="col"
            data-align={column.align}
            data-pinned={isPinned(columns, index)}
            aria-sort={direction}
          >
            {column.sortable === false ? (
              column.label
            ) : (
              <button
                type="button"
                className={styles.sortButton}
                tabIndex={copy ? -1 : undefined}
                onClick={() => onSort(column.id)}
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
  );
}
