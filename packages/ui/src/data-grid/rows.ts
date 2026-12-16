import type { CellValue, DataGridColumn, FilterValues, SortState } from './types';

const asText = (value: CellValue) => (value === null ? '' : String(value).toLowerCase());

export function filterRows<T>(
  rows: readonly T[],
  columns: readonly DataGridColumn<T>[],
  filters: FilterValues,
): readonly T[] {
  const active = columns.flatMap((column) => {
    const value = filters[column.id]?.trim();

    if (!column.filter || !value) {
      return [];
    }

    if (column.filter.type === 'custom') {
      const matches = column.filter.match(value);

      return matches ? [matches] : [];
    }

    // Text filters look for the text anywhere, select filters need the exact value.
    const needle = column.filter.type === 'text' ? value.toLowerCase() : value;
    const matches =
      column.filter.type === 'text'
        ? (row: T) => asText(column.accessor(row)).includes(needle)
        : (row: T) => String(column.accessor(row)) === needle;

    return [matches];
  });

  return active.length === 0 ? rows : rows.filter((row) => active.every((matches) => matches(row)));
}

const collators = new Map<string, Intl.Collator>();

function collatorFor(locale: string) {
  let collator = collators.get(locale);

  if (!collator) {
    // numeric: "Unit 9" before "Unit 10".
    collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
    collators.set(locale, collator);
  }

  return collator;
}

// Text is compared with the language rules, which is slow (about 200 ms for 100k addresses).
// Each distinct value is compared once, then the rows are sorted by its position: about 90 ms.
function sortKeys(values: readonly CellValue[], locale: string): number[] {
  const texts = values.filter((value): value is string => typeof value === 'string');
  const order = [...new Set(texts)].sort(collatorFor(locale).compare);
  const position = new Map(order.map((text, index) => [text, index]));

  return values.map((value) =>
    typeof value === 'number' ? value : value === null ? NaN : (position.get(value) ?? NaN),
  );
}

export function sortRows<T>(
  rows: readonly T[],
  column: DataGridColumn<T>,
  direction: SortState['direction'],
  locale: string,
): T[] {
  const keys = sortKeys(rows.map(column.sortValue ?? column.accessor), locale);
  const sign = direction === 'ascending' ? 1 : -1;
  const indexes = Array.from(rows.keys()).sort((a, b) => {
    const left = keys[a] ?? NaN;
    const right = keys[b] ?? NaN;

    // Empty values go last in both directions. Equal values keep their order.
    if (Number.isNaN(left) || Number.isNaN(right)) {
      return Number(Number.isNaN(left)) - Number(Number.isNaN(right)) || a - b;
    }

    return (left - right) * sign || a - b;
  });

  return indexes.map((index) => rows[index] as T);
}
