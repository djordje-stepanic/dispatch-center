import { useId } from 'react';
import { Button } from '../button/button';
import type { FilterValues } from './rows';
import type { DataGridColumn, DataGridLabels } from './types';
import styles from './data-grid.module.css';

interface FiltersProps<T> {
  columns: readonly DataGridColumn<T>[];
  values: FilterValues;
  labels: DataGridLabels;
  onChange: (columnId: string, value: string) => void;
  onClear: () => void;
}

// One field per filterable column, with the column name above the value.
export function Filters<T>({ columns, values, labels, onChange, onClear }: FiltersProps<T>) {
  const baseId = useId();
  const hasValues = Object.values(values).some((value) => value.trim() !== '');

  return (
    <div className={styles.filters} role="search" aria-label={labels.filters}>
      {columns.map((column) => {
        if (!column.filter) {
          return null;
        }
        const id = `${baseId}-${column.id}`;
        const value = values[column.id] ?? '';
        return (
          <div key={column.id} className={styles.field}>
            <label htmlFor={id}>{column.label}</label>
            {column.filter.type === 'text' ? (
              <input
                id={id}
                className={styles.input}
                type="search"
                value={value}
                autoComplete="off"
                onChange={(event) => onChange(column.id, event.target.value)}
              />
            ) : (
              <select
                id={id}
                className={styles.input}
                value={value}
                onChange={(event) => onChange(column.id, event.target.value)}
              >
                <option value="">{labels.all}</option>
                {column.filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}
      {hasValues && (
        <Button variant="ghost" className={styles.clear} onClick={onClear}>
          {labels.clearFilters}
        </Button>
      )}
    </div>
  );
}
