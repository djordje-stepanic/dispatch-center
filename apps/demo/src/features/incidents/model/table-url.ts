import type { DataGridView, SortState } from '@dispatch-center/ui';

// The table's filters, sort and page live in the URL, so a link or a reload opens the same
// rows: "?category=fire&time=2026-12-01/2026-12-05&sort=-time&page=11". Default values stay
// out of the URL, and parameters that belong to someone else (a host app) are kept as they are.

export interface TableUrlOptions {
  sortable: readonly string[];
  filterable: readonly string[];
  pageSizes: readonly number[];
  defaultSort: SortState;
  defaultPageSize: number;
}

const positive = /^[1-9]\d*$/;

function readSort(text: string | null, { sortable, defaultSort }: TableUrlOptions): SortState {
  const descending = text?.startsWith('-') ?? false;
  const columnId = descending ? text?.slice(1) : text;

  return columnId && sortable.includes(columnId)
    ? { columnId, direction: descending ? 'descending' : 'ascending' }
    : defaultSort;
}

/** The view a URL asks for. Anything unknown or out of range falls back to the default. */
export function readTableView(search: string, options: TableUrlOptions): DataGridView {
  const params = new URLSearchParams(search);
  const page = params.get('page') ?? '';
  const size = Number(params.get('size'));
  const filters: Record<string, string> = {};

  for (const id of options.filterable) {
    const value = params.get(id)?.trim();

    if (value) {
      filters[id] = value;
    }
  }

  return {
    filters,
    sort: readSort(params.get('sort'), options),
    // The grid moves a page past the end back to the last one.
    page: positive.test(page) ? Number(page) - 1 : 0,
    pageSize: options.pageSizes.includes(size) ? size : options.defaultPageSize,
  };
}

/** The query string for a view, "?…" or "" when everything is default. */
export function writeTableView(
  search: string,
  view: DataGridView,
  options: TableUrlOptions,
): string {
  const params = new URLSearchParams(search);

  for (const key of ['page', 'size', 'sort', ...options.filterable]) {
    params.delete(key);
  }

  for (const id of options.filterable) {
    const value = view.filters[id]?.trim();

    if (value) {
      params.set(id, value);
    }
  }

  const sort = view.sort ?? options.defaultSort;

  if (
    sort.columnId !== options.defaultSort.columnId ||
    sort.direction !== options.defaultSort.direction
  ) {
    params.set('sort', `${sort.direction === 'descending' ? '-' : ''}${sort.columnId}`);
  }

  if (view.page > 0) {
    params.set('page', String(view.page + 1));
  }

  if (view.pageSize !== options.defaultPageSize) {
    params.set('size', String(view.pageSize));
  }

  // "/" is allowed in a query, and the time range reads better with it.
  const query = params.toString().replaceAll('%2F', '/');

  return query ? `?${query}` : '';
}
