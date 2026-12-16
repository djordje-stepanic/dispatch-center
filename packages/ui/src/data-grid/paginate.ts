export interface PageWindow {
  /** Zero-based, already moved back if the list got shorter. */
  page: number;
  pageCount: number;
  /** Index of the first row on the page. */
  start: number;
  /** Index after the last row on the page. */
  end: number;
}

export function paginate(total: number, page: number, pageSize: number): PageWindow {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  // Filters can shrink the list under the current page. Show the last page then, not an empty one.
  const safePage = Math.min(Math.max(page, 0), pageCount - 1);
  const start = safePage * pageSize;

  return { page: safePage, pageCount, start, end: Math.min(start + pageSize, total) };
}
