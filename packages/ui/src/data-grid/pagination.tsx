import { useId } from 'react';
import { Button } from '../button/button';
import { Select } from '../field/field';
import { ChevronFirstIcon, ChevronLastIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons';
import type { PageWindow } from './paginate';
import type { DataGridLabels } from './types';
import styles from './data-grid.module.css';

interface PaginationProps {
  pageWindow: PageWindow;
  total: number;
  pageSize: number;
  pageSizes: readonly number[];
  labels: DataGridLabels;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function Pagination({
  pageWindow: { page, pageCount, start, end },
  total,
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
      {/* Announced after each page change. */}
      <p className={styles.range} aria-live="polite">
        {labels.range(total === 0 ? 0 : start + 1, end, total)}
      </p>
      <div className={styles.pageButtons}>
        <Button
          variant="ghost"
          iconOnly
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
