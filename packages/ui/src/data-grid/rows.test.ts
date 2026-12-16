import { describe, expect, it } from 'vitest';
import { filterRows, sortRows } from './rows';
import type { DataGridColumn } from './types';

interface Row {
  id: string;
  name: string | null;
  count: number;
  kind: string;
}

const rows: Row[] = [
  { id: 'a', name: 'Unit 10', count: 3, kind: 'fire' },
  { id: 'b', name: 'unit 9', count: 1, kind: 'medical' },
  { id: 'c', name: null, count: 2, kind: 'fire' },
  { id: 'd', name: 'Ćevap St', count: 2, kind: 'alarm' },
];

const name: DataGridColumn<Row> = {
  id: 'name',
  label: 'Name',
  accessor: (row) => row.name,
  filter: { type: 'text' },
};
const count: DataGridColumn<Row> = { id: 'count', label: 'Count', accessor: (row) => row.count };
const kind: DataGridColumn<Row> = {
  id: 'kind',
  label: 'Kind',
  accessor: (row) => row.kind,
  filter: { type: 'select', options: [] },
};
const ids = (list: readonly Row[]) => list.map((row) => row.id);

describe('filterRows', () => {
  it('finds text anywhere, ignoring case', () => {
    expect(ids(filterRows(rows, [name], { name: 'UNIT' }))).toEqual(['a', 'b']);
  });

  it('needs an exact match for a select filter', () => {
    expect(ids(filterRows(rows, [kind], { kind: 'fire' }))).toEqual(['a', 'c']);
  });

  it('combines filters', () => {
    expect(ids(filterRows(rows, [name, kind], { name: 'unit', kind: 'fire' }))).toEqual(['a']);
  });

  it('returns the same list when no filter is set', () => {
    expect(filterRows(rows, [name, kind], { name: '  ' })).toBe(rows);
  });
});

describe('sortRows', () => {
  it('sorts numbers and keeps the order of equal values', () => {
    expect(ids(sortRows(rows, count, 'ascending', 'en'))).toEqual(['b', 'c', 'd', 'a']);
    expect(ids(sortRows(rows, count, 'descending', 'en'))).toEqual(['a', 'c', 'd', 'b']);
  });

  it('sorts text by language rules, with numbers in natural order', () => {
    expect(ids(sortRows(rows, name, 'ascending', 'sr-Latn'))).toEqual(['d', 'b', 'a', 'c']);
  });

  it('sorts by the sort value when the column has one', () => {
    const labels: Record<string, string> = {
      fire: 'Požar',
      medical: 'Hitna pomoć',
      alarm: 'Alarm',
    };
    const byLabel = { ...kind, sortValue: (row: Row) => labels[row.kind] ?? null };

    expect(ids(sortRows(rows, byLabel, 'ascending', 'sr-Latn'))).toEqual(['d', 'b', 'a', 'c']);
  });

  it('puts empty values last in both directions', () => {
    expect(ids(sortRows(rows, name, 'descending', 'en')).at(-1)).toBe('c');
  });
});
