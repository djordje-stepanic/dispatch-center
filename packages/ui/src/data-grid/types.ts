import type { ReactNode } from 'react';

export type CellValue = string | number | null;

export interface DataGridColumn<T> {
  /** Stable key for the column. */
  id: string;
  label: string;
  /** Only screen readers get the label, e.g. for a column of buttons. */
  hideLabel?: boolean;
  /** The raw value. Sorting and filtering use it, so it stays a plain string or number. */
  accessor: (row: T) => CellValue;
  /** What sorting uses when the raw value is not what people read, e.g. a code with a label. */
  sortValue?: (row: T) => CellValue;
  /** Custom content for the cell, for example a badge. Defaults to the accessor value.
   *  Rows are reused from page to page, so the content should not keep its own state. */
  cell?: (row: T) => ReactNode;
  hidden?: boolean;
  /** Default true. */
  sortable?: boolean;
  filter?: DataGridFilter;
  /**
   * CSS width, default "10rem". The table has a fixed layout, so columns don't jump between pages.
   * When the columns are wider than the screen, the table scrolls sideways.
   */
  width?: string;
  /** Center fits a column of icons, end fits numbers. */
  align?: 'start' | 'center' | 'end';
  /** Stays in view while the table scrolls sideways, like a frozen column in a spreadsheet.
   *  "start" works for the first visible column, "end" for the last. */
  pinned?: 'start' | 'end';
}

export type DataGridFilter =
  { type: 'text' } | { type: 'select'; options: readonly { value: string; label: string }[] };

/** Same words as aria-sort, so the value goes straight to the header. */
type SortDirection = 'ascending' | 'descending';

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

// Texts come from the app, so the library has no language of its own.
export interface DataGridLabels {
  rowsPerPage: string;
  /** For example "1–50 of 100,000". */
  range: (first: number, last: number, total: number) => string;
  firstPage: string;
  previousPage: string;
  nextPage: string;
  lastPage: string;
  /** Name of the filter area. */
  filters: string;
  /** First option of a select filter. */
  all: string;
  clearFilters: string;
  /** Button that shows the filters on small screens, e.g. "Filters (2)". */
  filterToggle: (activeCount: number) => string;
  columns: string;
  /** Shown and announced while the rows load. */
  loading: string;
  loadError: string;
  retry: string;
  /** There are no rows at all. */
  noRows: string;
  /** The filters hide every row. */
  noResults: string;
}

export type DataGridStatus = 'loading' | 'error' | 'ready';
