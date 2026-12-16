import { describe, expect, it } from 'vitest';
import { readTableView, writeTableView, type TableUrlOptions } from './table-url';

const options: TableUrlOptions = {
  sortable: ['time', 'type', 'address'],
  filterable: ['type', 'category', 'time'],
  pageSizes: [25, 50, 100],
  defaultSort: { columnId: 'time', direction: 'descending' },
  defaultPageSize: 50,
};

const defaultView = {
  filters: {},
  sort: options.defaultSort,
  page: 0,
  pageSize: 50,
};

describe('table URL', () => {
  it('opens the default view when the URL says nothing', () => {
    expect(readTableView('', options)).toEqual(defaultView);
    expect(writeTableView('', defaultView, options)).toBe('');
  });

  it('reads filters, sort, page and page size, with the page counted from 1', () => {
    expect(
      readTableView(
        '?category=fire&time=2026-12-01/2026-12-05&sort=address&page=11&size=100',
        options,
      ),
    ).toEqual({
      filters: { category: 'fire', time: '2026-12-01/2026-12-05' },
      sort: { columnId: 'address', direction: 'ascending' },
      page: 10,
      pageSize: 100,
    });
  });

  it('writes the same URL back, readable, without defaults', () => {
    const view = {
      filters: { type: 'aid response', category: '', time: '2026-12-01/2026-12-05' },
      sort: { columnId: 'type', direction: 'descending' as const },
      page: 10,
      pageSize: 50,
    };

    expect(writeTableView('', view, options)).toBe(
      '?type=aid+response&time=2026-12-01/2026-12-05&sort=-type&page=11',
    );
    expect(readTableView(writeTableView('', view, options), options)).toEqual({
      ...view,
      filters: { type: 'aid response', time: '2026-12-01/2026-12-05' },
    });
  });

  it('keeps parameters that are not the table’s', () => {
    expect(writeTableView('?brand=northgate&page=3', defaultView, options)).toBe(
      '?brand=northgate',
    );
  });

  it('falls back to defaults for what it does not know', () => {
    expect(readTableView('?sort=-secret&page=0&size=7&unknown=1', options)).toEqual(defaultView);
    expect(readTableView('?page=-2', options).page).toBe(0);
    expect(readTableView('?page=2.5', options).page).toBe(0);
  });
});
