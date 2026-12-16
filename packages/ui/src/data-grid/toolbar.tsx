import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../button/button';
import { Input, Select } from '../field/field';
import { ColumnsIcon, FilterIcon } from '../icons';
import type { FilterValues } from './rows';
import type { DataGridColumn, DataGridLabels } from './types';
import styles from './data-grid.module.css';

interface ToolbarProps<T> {
  columns: readonly DataGridColumn<T>[];
  hidden: ReadonlySet<string>;
  filters: FilterValues;
  labels: DataGridLabels;
  onFilterChange: (columnId: string, value: string) => void;
  onClearFilters: () => void;
  onToggleColumn: (columnId: string) => void;
}

export function Toolbar<T>({
  columns,
  hidden,
  filters,
  labels,
  onFilterChange,
  onClearFilters,
  onToggleColumn,
}: ToolbarProps<T>) {
  const baseId = useId();
  const columnsButton = useRef<HTMLButtonElement>(null);
  // On narrow screens the filters fold behind a button, so the rows stay in view.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);

  const visible = columns.filter((column) => !hidden.has(column.id));
  const activeFilters = visible.filter((column) => filters[column.id]?.trim()).length;

  // Escape closes the column list and puts focus back on its button, like a menu.
  useEffect(() => {
    if (!columnsOpen) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setColumnsOpen(false);
        columnsButton.current?.focus();
      }
    }

    document.addEventListener('keydown', closeOnEscape);

    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [columnsOpen]);

  return (
    <div className={styles.toolbar}>
      <div className={styles.toolbarButtons}>
        <Button
          className={styles.filterToggle}
          variant="ghost"
          aria-expanded={filtersOpen}
          aria-controls={`${baseId}-filters`}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <FilterIcon />
          {labels.filterToggle(activeFilters)}
        </Button>
        <Button
          ref={columnsButton}
          variant="ghost"
          aria-expanded={columnsOpen}
          aria-controls={`${baseId}-columns`}
          onClick={() => setColumnsOpen(!columnsOpen)}
        >
          <ColumnsIcon />
          {labels.columns}
        </Button>
      </div>

      <div
        id={`${baseId}-filters`}
        className={styles.filters}
        role="search"
        aria-label={labels.filters}
        data-open={filtersOpen || undefined}
      >
        {visible.map((column) => {
          if (!column.filter) {
            return null;
          }

          const id = `${baseId}-${column.id}`;
          const value = filters[column.id] ?? '';

          return (
            <div key={column.id} className={styles.field}>
              <label htmlFor={id}>{column.label}</label>
              {column.filter.type === 'text' ? (
                <Input
                  id={id}
                  type="search"
                  value={value}
                  autoComplete="off"
                  onChange={(event) => onFilterChange(column.id, event.target.value)}
                />
              ) : (
                <Select
                  id={id}
                  value={value}
                  onChange={(event) => onFilterChange(column.id, event.target.value)}
                >
                  <option value="">{labels.all}</option>
                  {column.filter.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </div>
          );
        })}
        {activeFilters > 0 && (
          <Button variant="ghost" onClick={onClearFilters}>
            {labels.clearFilters}
          </Button>
        )}
      </div>

      {columnsOpen && (
        <fieldset id={`${baseId}-columns`} className={styles.columnsPanel}>
          <legend>{labels.columns}</legend>
          {columns.map((column) => {
            const isOnlyVisible = visible.length === 1 && !hidden.has(column.id);

            return (
              <label key={column.id} className={styles.columnOption}>
                <input
                  type="checkbox"
                  checked={!hidden.has(column.id)}
                  // The table always keeps at least one column.
                  disabled={isOnlyVisible}
                  onChange={() => onToggleColumn(column.id)}
                />
                {column.label}
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
