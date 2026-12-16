import { useId, useState } from 'react';
import { Button } from '../button/button';
import { Input, Select } from '../field/field';
import { ChevronFirstIcon, ChevronLastIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons';
import type { PageWindow } from './paginate';
import type { DataGridLabels } from './types';
import styles from './data-grid.module.css';

interface PaginationProps {
  pageWindow: PageWindow;
  /** "1–50 of 100,000", or what the grid is doing while there are no rows. */
  rangeText: string;
  pageSize: number;
  pageSizes: readonly number[];
  labels: DataGridLabels;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function Pagination({
  pageWindow: { page, pageCount },
  rangeText,
  pageSize,
  pageSizes,
  labels,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const sizeId = useId();
  const isFirst = page === 0;
  const isLast = page === pageCount - 1;

  // aria-disabled instead of disabled: a focused "Next" button stays focused on the last page.
  function goTo(target: number, allowed: boolean) {
    if (allowed) {
      onPageChange(target);
    }
  }

  return (
    <div className={styles.pagination}>
      <div className={styles.pageSize}>
        <label htmlFor={sizeId}>{labels.rowsPerPage}</label>
        <Select
          id={sizeId}
          className={styles.pageSizeSelect}
          value={pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {pageSizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </Select>
      </div>
      {/* Announced after each page change and when loading is done. */}
      <p className={styles.range} aria-live="polite">
        {rangeText}
      </p>
      <div className={styles.pageButtons}>
        <Button
          variant="ghost"
          iconOnly
          className={styles.pageEdge}
          aria-label={labels.firstPage}
          aria-disabled={isFirst}
          onClick={() => goTo(0, !isFirst)}
        >
          <ChevronFirstIcon />
        </Button>
        <Button
          variant="ghost"
          iconOnly
          aria-label={labels.previousPage}
          aria-disabled={isFirst}
          onClick={() => goTo(page - 1, !isFirst)}
        >
          <ChevronLeftIcon />
        </Button>
        <PageJump page={page} pageCount={pageCount} labels={labels} onPageChange={onPageChange} />
        <Button
          variant="ghost"
          iconOnly
          aria-label={labels.nextPage}
          aria-disabled={isLast}
          onClick={() => goTo(page + 1, !isLast)}
        >
          <ChevronRightIcon />
        </Button>
        <Button
          variant="ghost"
          iconOnly
          className={styles.pageEdge}
          aria-label={labels.lastPage}
          aria-disabled={isLast}
          onClick={() => goTo(pageCount - 1, !isLast)}
        >
          <ChevronLastIcon />
        </Button>
      </div>
    </div>
  );
}

interface PageJumpProps {
  page: number;
  pageCount: number;
  labels: DataGridLabels;
  onPageChange: (page: number) => void;
}

/** "Page [11] of 2,000": goes straight to a page instead of pressing "Next" ten times. */
function PageJump({ page, pageCount, labels, onPageChange }: PageJumpProps) {
  const inputId = useId();
  const countId = useId();
  // What the user is typing. Null shows the current page, so paging with the arrows updates it.
  const [draft, setDraft] = useState<string | null>(null);
  const digits = String(pageCount).length;

  // Only on Enter or when the field loses focus: typing "11" must not stop at page 1 first.
  function commit() {
    if (draft === null) {
      return;
    }

    const number = Number(draft.trim());

    setDraft(null);

    if (draft.trim() === '' || !Number.isInteger(number)) {
      return;
    }

    // The field counts from 1, the grid from 0. Out of range goes to the first or last page.
    const target = Math.min(Math.max(number, 1), pageCount) - 1;

    if (target !== page) {
      onPageChange(target);
    }
  }

  return (
    <div className={styles.pageJump}>
      <label htmlFor={inputId}>{labels.page}</label>
      <Input
        id={inputId}
        className={styles.pageInput}
        style={{ width: `calc(${String(Math.max(digits, 2))}ch + 2 * var(--dc-space-3) + 2px)` }}
        type="text"
        inputMode="numeric"
        enterKeyHint="go"
        autoComplete="off"
        value={draft ?? String(page + 1)}
        onChange={(event) => {
          setDraft(event.target.value.replace(/\D/g, ''));
        }}
        onFocus={(event) => {
          event.target.select();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          } else if (event.key === 'Escape') {
            setDraft(null);
          }
        }}
        onBlur={commit}
        aria-describedby={countId}
      />
      <span id={countId}>{labels.pageCount(pageCount)}</span>
    </div>
  );
}
