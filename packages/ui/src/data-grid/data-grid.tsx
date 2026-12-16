import { useDeferredValue, useId, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../button/button';
import { ColGroup, defaultColumnWidth, HeaderRow, pinnedSide } from './header-row';
import { Toolbar } from './toolbar';
import { paginate } from './paginate';
import { Pagination } from './pagination';
import type {
  DataGridColumn,
  DataGridLabels,
  DataGridStatus,
  DataGridView,
  SortState,
} from './types';
import { useSideScroll } from './use-side-scroll';
import { useStickyHeader } from './use-sticky-header';
import { useViewRows } from './use-view-rows';
import styles from './data-grid.module.css';

export interface DataGridProps<T> {
  rows: readonly T[];
  columns: readonly DataGridColumn<T>[];
  /** Accessible name of the table. */
  label: string;
  labels: DataGridLabels;
  pageSizes?: readonly number[];
  /** Should be one of pageSizes. */
  defaultPageSize?: number;
  defaultSort?: SortState;
  /**
   * Filters, sort and page, when the app owns them (controlled), e.g. to keep them in the URL.
   * Without it the grid keeps them itself, starting from defaultSort and defaultPageSize.
   */
  view?: DataGridView;
  /** Every change the user makes to the view, in both modes. */
  onViewChange?: (view: DataGridView) => void;
  /** For sorting text by the rules of the language. */
  locale?: string;
  /** The data comes from the app, so the app says when it is loading or failed. */
  status?: DataGridStatus;
  /** Shows a "Try again" button when loading failed. */
  onRetry?: (() => void) | undefined;
  className?: string | undefined;
}

const defaultPageSizes = [25, 50, 100];
// Different widths per cell, so the placeholder looks like text and not like a grid of bars.
const skeletonWidths = ['72%', '48%', '86%', '60%', '78%', '54%', '66%'];
const skeletonRows = Array.from({ length: 12 }, (_, index) => index);

export function DataGrid<T>({
  rows,
  columns,
  label,
  labels,
  pageSizes = defaultPageSizes,
  defaultPageSize = 50,
  defaultSort,
  view: controlledView,
  onViewChange,
  locale = 'en',
  status = 'ready',
  onRetry,
  className,
}: DataGridProps<T>) {
  const captionId = useId();
  const [ownView, setOwnView] = useState<DataGridView>({
    filters: {},
    sort: defaultSort,
    page: 0,
    pageSize: defaultPageSize,
  });
  const current = controlledView ?? ownView;
  const { filters, sort, page, pageSize } = current;
  const [hidden, setHidden] = useState<ReadonlySet<string>>(
    () =>
      new Set(
        columns
          .filter((column) => column.hidden && column.hideable !== false)
          .map((column) => column.id),
      ),
  );
  // Typing updates the field right away; the 100k rows are filtered when React has time.
  const deferredFilters = useDeferredValue(filters);
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stickyInnerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const stuck = useStickyHeader(theadRef, stickyRef);
  const sideScroll = useSideScroll(scrollRef, tableRef);
  // Set when the user pages or sorts, so the first of the new rows is brought into view.
  const revealRef = useRef(false);

  // New rows start at the first one. Paging and sorting also scroll the page back to the
  // table when it is above the screen. Filtering doesn't, the filter fields are up there.
  useLayoutEffect(() => {
    const region = scrollRef.current;
    const sticky = stickyRef.current;

    if (!region || !sticky) {
      return;
    }

    region.scrollTop = 0;

    if (!revealRef.current) {
      return;
    }

    revealRef.current = false;
    const top = Number.parseFloat(getComputedStyle(sticky).top) || 0;

    if (region.getBoundingClientRect().top < top) {
      region.scrollIntoView({ block: 'start' });
    }
  }, [page, pageSize, sort, deferredFilters]);

  const visibleColumns = columns.filter((column) => !hidden.has(column.id));
  // Focus and scrollIntoView keep cells out from under the pinned columns.
  const pinnedWidth = (index: number) =>
    pinnedSide(visibleColumns, index)
      ? (visibleColumns[index]?.width ?? defaultColumnWidth)
      : '0px';
  const scrollPadding = `0 ${pinnedWidth(visibleColumns.length - 1)} 0 ${pinnedWidth(0)}`;
  // Sorted first, then filtered: a key press only filters (a few ms for 100k rows).
  const filtered = useViewRows(rows, columns, sort, deferredFilters, locale);
  const pageWindow = paginate(filtered.length, page, pageSize);
  // Only one page is rendered, so 100k rows cost the same as 50.
  const pageRows = filtered.slice(pageWindow.start, pageWindow.end);
  const hasFilters = Object.values(filters).some(Boolean);
  const view = status === 'ready' ? (filtered.length > 0 ? 'rows' : 'empty') : status;
  const rangeText =
    status === 'loading'
      ? labels.loading
      : status === 'error'
        ? ''
        : labels.range(
            filtered.length === 0 ? 0 : pageWindow.start + 1,
            pageWindow.end,
            filtered.length,
          );

  // One change, one call: the app gets the whole new view, never a half-updated one.
  function changeView(change: Partial<DataGridView>) {
    const next = { ...current, ...change };

    if (!controlledView) {
      setOwnView(next);
    }

    onViewChange?.(next);
  }

  function changeFilter(columnId: string, value: string) {
    changeView({ filters: { ...filters, [columnId]: value }, page: 0 });
  }

  function clearFilters() {
    changeView({ filters: {}, page: 0 });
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

    changeView({ sort: { columnId, direction }, page: 0 });
    revealRef.current = true;
  }

  function changePage(target: number) {
    changeView({ page: target });
    revealRef.current = true;
  }

  function changePageSize(size: number) {
    // Keep the first visible row on screen.
    changeView({ page: Math.floor(pageWindow.start / size), pageSize: size });
    revealRef.current = true;
  }

  return (
    <div
      className={[styles.grid, className].filter(Boolean).join(' ')}
      data-scrolled={sideScroll.scrolledFromStart || undefined}
      data-more={sideScroll.moreAtEnd || undefined}
    >
      <Toolbar
        columns={columns}
        hidden={hidden}
        filters={filters}
        labels={labels}
        onFilterChange={changeFilter}
        onClearFilters={clearFilters}
        onToggleColumn={toggleColumn}
      />
      {/* A copy of the header that stays under the app's top bar while the page scrolls, like the
          sticky header in Ant Design. Pointer users can sort from it. Keyboard and screen reader
          users have the real header in the table, so the copy is hidden from them. */}
      <div
        ref={stickyRef}
        className={styles.stickyHead}
        data-stuck={stuck || undefined}
        aria-hidden="true"
      >
        <div ref={stickyInnerRef} className={styles.stickyHeadInner}>
          <table className={styles.table}>
            <ColGroup columns={visibleColumns} />
            <thead>
              <HeaderRow columns={visibleColumns} sort={sort} onSort={toggleSort} copy />
            </thead>
          </table>
        </div>
      </div>
      <div className={styles.scrollFrame}>
        {/* Focusable, so keyboard users can scroll a table wider than the screen. */}
        <div
          ref={scrollRef}
          className={styles.scroll}
          role="region"
          aria-labelledby={captionId}
          tabIndex={0}
          style={{ scrollPadding }}
          // Dim the old rows while new filter results are on the way.
          data-stale={filters !== deferredFilters || undefined}
          // The header copy follows when the table scrolls sideways.
          onScroll={(event) => {
            if (stickyInnerRef.current) {
              stickyInnerRef.current.scrollLeft = event.currentTarget.scrollLeft;
            }

            sideScroll.update(event.currentTarget);
          }}
        >
          <table
            ref={tableRef}
            className={styles.table}
            aria-busy={status === 'loading' || undefined}
          >
            <caption id={captionId} className={styles.caption}>
              {label}
            </caption>
            <ColGroup columns={visibleColumns} />
            <thead ref={theadRef}>
              <HeaderRow columns={visibleColumns} sort={sort} onSort={toggleSort} />
            </thead>
            {/* The key starts the fade-in again only when the view changes, not on every page. */}
            <tbody
              key={view}
              className={styles.body}
              data-view={view}
              aria-hidden={view === 'loading' || undefined}
            >
              {view === 'rows' &&
                // Keyed by position on the page, so paging and sorting only change the text in
                // the rows (like row recycling in AG Grid). With a key per incident React removes
                // all rows first, the page gets short for a moment and Safari jumps to the top.
                pageRows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {visibleColumns.map((column, columnIndex) => (
                      <td
                        key={column.id}
                        data-align={column.align}
                        data-pinned={pinnedSide(visibleColumns, columnIndex)}
                      >
                        {column.cell ? column.cell(row) : column.accessor(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              {view === 'loading' &&
                skeletonRows.map((rowIndex) => (
                  <tr key={rowIndex}>
                    {visibleColumns.map((column, columnIndex) => (
                      <td
                        key={column.id}
                        data-align={column.align}
                        data-pinned={pinnedSide(visibleColumns, columnIndex)}
                      >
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
      </div>
      <Pagination
        pageWindow={pageWindow}
        rangeText={rangeText}
        pageSize={pageSize}
        pageSizes={pageSizes}
        labels={labels}
        onPageChange={changePage}
        onPageSizeChange={changePageSize}
      />
    </div>
  );
}
