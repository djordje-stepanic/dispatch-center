import type { ReactNode } from 'react';

export type CellValue = string | number | null;

export interface DataGridColumn<T> {
  /** Stable key for the column. */
  id: string;
  label: string;
  /** The raw value. Sorting and filtering use it, so it stays a plain string or number. */
  accessor: (row: T) => CellValue;
  /** Custom content for the cell, for example a badge. Defaults to the accessor value. */
  cell?: (row: T) => ReactNode;
  hidden?: boolean;
  /** CSS width, e.g. "12rem". The table has a fixed layout, so columns don't jump between pages. */
  width?: string;
  align?: 'start' | 'end';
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
}
