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
  /**
   * Default true. False keeps the column always on screen and out of the column list,
   * e.g. a column of row buttons. Hiding it would leave a table with no data to act on.
   */
  hideable?: boolean;
  /** Default true. */
  sortable?: boolean;
  filter?: DataGridFilter<T>;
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

export type DataGridFilter<T> =
  | { type: 'text' }
  | { type: 'select'; options: readonly { value: string; label: string }[] }
  | {
      /** The app draws the field, for example a date range picker, and decides which rows match. */
      type: 'custom';
      render: (field: DataGridFilterField) => ReactNode;
      /**
       * Called once per filter value, not once per row. Returns the test for a row, or null when
       * the value doesn't filter anything (empty or not complete yet).
       */
      match: (value: string) => ((row: T) => boolean) | null;
    };

/** What a custom filter field gets from the grid. */
export interface DataGridFilterField {
  /** A unique id the control can use. */
  id: string;
  /** Id of the label. The control is named with aria-labelledby. */
  labelId: string;
  value: string;
  onChange: (value: string) => void;
}

/** Same words as aria-sort, so the value goes straight to the header. */
type SortDirection = 'ascending' | 'descending';

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

/** Filter values by column id. Values are text, so the whole view fits in a URL. */
export type FilterValues = Readonly<Record<string, string>>;

/**
 * What the user picked in the table. The app can own it (controlled), for example to keep it
 * in the URL, so a link or a reload opens the same rows.
 */
export interface DataGridView {
  filters: FilterValues;
  sort: SortState | undefined;
  /** Zero-based. */
  page: number;
  pageSize: number;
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
  /** Label of the field that jumps to a page, e.g. "Page". */
  page: string;
  /** After the page field, e.g. "of 2,000". */
  pageCount: (count: number) => string;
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
