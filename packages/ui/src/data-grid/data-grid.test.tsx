import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid } from './data-grid';
import type { DataGridColumn, DataGridLabels, DataGridView } from './types';

interface Row {
  id: string;
  name: string;
  count: number;
}

const rows: Row[] = Array.from({ length: 120 }, (_, index) => ({
  id: `r${index + 1}`,
  name: `Row ${index + 1}`,
  count: index + 1,
}));

const columns: DataGridColumn<Row>[] = [
  { id: 'name', label: 'Name', accessor: (row) => row.name, filter: { type: 'text' } },
  { id: 'count', label: 'Count', accessor: (row) => row.count, align: 'end' },
  { id: 'secret', label: 'Secret', accessor: (row) => row.id, hidden: true },
];

const labels: DataGridLabels = {
  rowsPerPage: 'Rows per page',
  range: (first, last, total) => `${first}–${last} of ${total}`,
  firstPage: 'First page',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  lastPage: 'Last page',
  page: 'Page',
  pageCount: (count) => `of ${count}`,
  filters: 'Filters',
  all: 'All',
  clearFilters: 'Clear filters',
  filterToggle: (count) => (count > 0 ? `Filters (${count})` : 'Filters'),
  columns: 'Columns',
  loading: 'Loading…',
  loadError: 'Could not load.',
  retry: 'Try again',
  noRows: 'Nothing here yet.',
  noResults: 'No results match these filters.',
};

function renderGrid(props: Partial<Parameters<typeof DataGrid<Row>>[0]> = {}) {
  return render(
    <DataGrid rows={rows} columns={columns} label="Things" labels={labels} {...props} />,
  );
}

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);
const firstCell = () => within(bodyRows()[0] ?? document.body).getAllByRole('cell')[0];

describe('DataGrid', () => {
  it('is a named table with a header for each visible column', () => {
    renderGrid();

    expect(screen.getByRole('table', { name: 'Things' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Name',
      'Count',
    ]);
  });

  it('shows only the first page', () => {
    renderGrid();

    expect(bodyRows()).toHaveLength(50);
    expect(firstCell()).toHaveTextContent('Row 1');
    expect(screen.getByText('1–50 of 120')).toBeInTheDocument();
  });

  it('uses the custom cell content when there is one', () => {
    renderGrid({
      columns: [
        {
          id: 'name',
          label: 'Name',
          accessor: (row) => row.name,
          cell: (row) => <b>{row.name}!</b>,
        },
      ],
    });

    expect(firstCell()).toHaveTextContent('Row 1!');
  });

  it('moves between pages', async () => {
    const user = userEvent.setup();

    renderGrid();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(firstCell()).toHaveTextContent('Row 51');

    await user.click(screen.getByRole('button', { name: 'Last page' }));
    expect(bodyRows()).toHaveLength(20);
    expect(screen.getByText('101–120 of 120')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'First page' }));
    expect(firstCell()).toHaveTextContent('Row 1');
  });

  it('jumps to the page typed in the page field, on Enter', async () => {
    const user = userEvent.setup();

    renderGrid({ defaultPageSize: 25, pageSizes: [25] });
    const field = screen.getByRole('textbox', { name: 'Page' });

    expect(field).toHaveValue('1');
    expect(field).toHaveAccessibleDescription('of 5');

    await user.click(field);
    await user.keyboard('4');
    // Nothing moves while the user types.
    expect(firstCell()).toHaveTextContent('Row 1');
    await user.keyboard('{Enter}');

    expect(firstCell()).toHaveTextContent('Row 76');
    expect(screen.getByText('76–100 of 120')).toBeInTheDocument();

    // The arrows update the field.
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(field).toHaveValue('5');
  });

  it('keeps the page field in range and ignores what is not a number', async () => {
    const user = userEvent.setup();

    renderGrid({ defaultPageSize: 25, pageSizes: [25] });
    const field = screen.getByRole('textbox', { name: 'Page' });

    await user.click(field);
    await user.keyboard('99{Enter}');
    expect(screen.getByText('101–120 of 120')).toBeInTheDocument();
    expect(field).toHaveValue('5');

    await user.clear(field);
    await user.type(field, 'x');
    expect(field).toHaveValue('');
    // Leaving an empty field shows the current page again.
    await user.tab();
    expect(field).toHaveValue('5');

    await user.click(field);
    await user.keyboard('2{Escape}');
    expect(field).toHaveValue('5');
    expect(screen.getByText('101–120 of 120')).toBeInTheDocument();

    // Leaving the field with a page in it goes there, like Enter.
    await user.clear(field);
    await user.type(field, '2');
    await user.tab();
    expect(screen.getByText('26–50 of 120')).toBeInTheDocument();
  });

  it('shows the first of the new rows after paging or sorting, but not after filtering', async () => {
    const user = userEvent.setup();

    renderGrid();
    // The user scrolled the rows and the page, so the top of the table is above the screen.
    const region = screen.getByRole('region', { name: 'Things' });

    region.scrollTop = 300;
    region.getBoundingClientRect = () => ({ top: -500 }) as DOMRect;
    const scrollIntoView = vi.fn();

    region.scrollIntoView = scrollIntoView;

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(region.scrollTop).toBe(0);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'start' });

    const countHeader = screen.getByRole('columnheader', { name: 'Count' });

    await user.click(within(countHeader).getByRole('button'));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '25');
    expect(scrollIntoView).toHaveBeenCalledTimes(3);

    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'row 11');
    expect(await screen.findByText('1–11 of 11')).toBeInTheDocument();
    expect(scrollIntoView).toHaveBeenCalledTimes(3);
  });

  it('keeps focus on "Next page" when it reaches the last page', async () => {
    const user = userEvent.setup();

    renderGrid({ defaultPageSize: 100, pageSizes: [100] });
    const next = screen.getByRole('button', { name: 'Next page' });

    await user.click(next);
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).toHaveFocus();

    await user.click(next);
    expect(screen.getByText('101–120 of 120')).toBeInTheDocument();
  });

  it('keeps the first visible row when the page size changes', async () => {
    const user = userEvent.setup();

    renderGrid({ defaultPageSize: 25 });

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(firstCell()).toHaveTextContent('Row 51');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '50');
    expect(firstCell()).toHaveTextContent('Row 51');
    expect(bodyRows()).toHaveLength(50);
  });

  it('lets keyboard users scroll a wide table', () => {
    renderGrid();

    expect(screen.getByRole('region', { name: 'Things' })).toHaveAttribute('tabindex', '0');
  });

  it('sorts by a column and says so in the header', async () => {
    const user = userEvent.setup();

    renderGrid();
    const header = screen.getByRole('columnheader', { name: 'Count' });

    await user.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    expect(firstCell()).toHaveTextContent('Row 1');

    await user.click(within(header).getByRole('button'));
    expect(header).toHaveAttribute('aria-sort', 'descending');
    expect(firstCell()).toHaveTextContent('Row 120');
  });

  it('sorts once, not again for each page or key press', async () => {
    const user = userEvent.setup();
    const sortValue = vi.fn((row: Row) => -row.count);
    const sortable = columns.map((column) =>
      column.id === 'count' ? { ...column, sortValue } : column,
    );

    renderGrid({ columns: sortable, defaultSort: { columnId: 'count', direction: 'ascending' } });
    expect(firstCell()).toHaveTextContent('Row 120');
    const calls = sortValue.mock.calls.length;

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'row 1');

    expect(await screen.findByText('1–32 of 32')).toBeInTheDocument();
    expect(sortValue).toHaveBeenCalledTimes(calls);
  });

  it('filters by a column, goes back to the first page and can clear the filter', async () => {
    const user = userEvent.setup();

    renderGrid();
    await user.click(screen.getByRole('button', { name: 'Next page' }));

    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'row 11');

    expect(await screen.findByText('1–11 of 11')).toBeInTheDocument();
    expect(firstCell()).toHaveTextContent('Row 11');

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('1–50 of 120')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Name' })).toHaveValue('');
  });

  it('hides and shows columns from the column list', async () => {
    const user = userEvent.setup();

    renderGrid();

    await user.click(screen.getByRole('button', { name: 'Columns' }));
    const list = screen.getByRole('group', { name: 'Columns' });

    expect(within(list).getByRole('checkbox', { name: 'Secret' })).not.toBeChecked();

    await user.click(within(list).getByRole('checkbox', { name: 'Secret' }));
    expect(screen.getByRole('columnheader', { name: 'Secret' })).toBeInTheDocument();

    await user.click(within(list).getByRole('checkbox', { name: 'Count' }));
    expect(screen.queryByRole('columnheader', { name: 'Count' })).not.toBeInTheDocument();
  });

  it('keeps at least one column', async () => {
    const user = userEvent.setup();

    renderGrid();
    await user.click(screen.getByRole('button', { name: 'Columns' }));
    const list = screen.getByRole('group', { name: 'Columns' });

    await user.click(within(list).getByRole('checkbox', { name: 'Count' }));

    expect(within(list).getByRole('checkbox', { name: 'Name' })).toBeDisabled();
  });

  it('keeps any one column of data, not a column of buttons alone', async () => {
    const user = userEvent.setup();

    renderGrid({
      columns: [
        ...columns,
        {
          id: 'actions',
          label: 'Actions',
          hideLabel: true,
          hideable: false,
          accessor: () => null,
          cell: (row) => <button type="button">Edit {row.name}</button>,
        },
      ],
    });
    await user.click(screen.getByRole('button', { name: 'Columns' }));
    const list = screen.getByRole('group', { name: 'Columns' });

    // Always shown, so it is not in the list.
    expect(within(list).queryByRole('checkbox', { name: 'Actions' })).not.toBeInTheDocument();

    // Any column can be the last one with data.
    await user.click(within(list).getByRole('checkbox', { name: 'Name' }));
    expect(within(list).getByRole('checkbox', { name: 'Count' })).toBeDisabled();
    await user.click(within(list).getByRole('checkbox', { name: 'Secret' }));
    expect(within(list).getByRole('checkbox', { name: 'Count' })).toBeEnabled();
    await user.click(within(list).getByRole('checkbox', { name: 'Count' }));
    expect(within(list).getByRole('checkbox', { name: 'Secret' })).toBeDisabled();

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Secret',
      'Actions',
    ]);
  });

  it('closes the column list with Escape and returns focus to its button', async () => {
    const user = userEvent.setup();

    renderGrid();
    const button = screen.getByRole('button', { name: 'Columns' });

    await user.click(button);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('group', { name: 'Columns' })).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });

  it('clears the filter of a column that gets hidden', async () => {
    const user = userEvent.setup();

    renderGrid();
    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'row 11');
    expect(await screen.findByText('1–11 of 11')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Columns' }));
    await user.click(screen.getByRole('checkbox', { name: 'Name' }));

    expect(await screen.findByText('1–50 of 120')).toBeInTheDocument();
  });

  it('shows placeholder rows while loading and says so', () => {
    renderGrid({ status: 'loading' });

    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryAllByRole('cell')).toHaveLength(0);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('shows an error that can be retried', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    renderGrid({ status: 'error', onRetry });

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load.');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('says when there are no rows', () => {
    renderGrid({ rows: [] });

    expect(screen.getByRole('cell')).toHaveTextContent('Nothing here yet.');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('offers to clear filters that hide every row', async () => {
    const user = userEvent.setup();

    renderGrid();

    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'nothing like this');
    const message = await screen.findByRole('cell');

    expect(message).toHaveTextContent('No results match these filters.');

    await user.click(within(message).getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('1–50 of 120')).toBeInTheDocument();
  });

  // The copy comes before the table in the page, so its thead is the first one.
  const headerCopy = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('thead') ?? document.body;

  it('keeps a pinned first column in place', () => {
    renderGrid({
      columns: columns.map((column, index) =>
        index === 0 ? { ...column, pinned: 'start' as const } : column,
      ),
    });
    const table = screen.getByRole('table');

    expect(within(table).getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'data-pinned',
    );
    expect(firstCell()).toHaveAttribute('data-pinned');
    expect(within(table).getByRole('columnheader', { name: 'Count' })).not.toHaveAttribute(
      'data-pinned',
    );
  });

  it('keeps a pinned last column in place, with its label for screen readers only', () => {
    renderGrid({
      columns: [
        ...columns,
        {
          id: 'actions',
          label: 'Actions',
          hideLabel: true,
          accessor: () => null,
          sortable: false,
          pinned: 'end',
        },
      ],
    });

    const header = screen.getByRole('columnheader', { name: 'Actions' });

    expect(header).toHaveAttribute('data-pinned', 'end');
    expect(within(header).getByText('Actions')).toHaveClass(/visuallyHidden/);
  });

  it('marks when the table is scrolled sideways and when there is more to the side', () => {
    const { container } = renderGrid();
    const grid = container.firstElementChild;
    const region = screen.getByRole('region', { name: 'Things' });

    Object.defineProperties(region, {
      scrollWidth: { value: 1000 },
      clientWidth: { value: 400 },
    });

    region.scrollLeft = 0;
    fireEvent.scroll(region);
    expect(grid).toHaveAttribute('data-more');
    expect(grid).not.toHaveAttribute('data-scrolled');

    region.scrollLeft = 600;
    fireEvent.scroll(region);
    expect(grid).toHaveAttribute('data-scrolled');
    expect(grid).not.toHaveAttribute('data-more');
  });

  it('keeps the sticky header copy away from keyboard and screen reader users', () => {
    const { container } = renderGrid();
    const copy = headerCopy(container);

    expect(copy.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);

    for (const button of copy.querySelectorAll('button')) {
      expect(button).toHaveAttribute('tabindex', '-1');
    }
  });

  it('sorts from the sticky header copy too', async () => {
    const user = userEvent.setup();
    const { container } = renderGrid();

    await user.click(within(headerCopy(container)).getByText('Count'));

    expect(screen.getByRole('columnheader', { name: 'Count' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });

  it('lets the app own the view: it opens where the app says and reports each change', async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();

    function Owned() {
      const [view, setView] = useState<DataGridView>({
        filters: { name: 'Row 1' },
        sort: { columnId: 'count', direction: 'descending' },
        page: 1,
        pageSize: 25,
      });

      return (
        <DataGrid
          rows={rows}
          columns={columns}
          label="Things"
          labels={labels}
          view={view}
          onViewChange={(next) => {
            setView(next);
            onViewChange(next);
          }}
        />
      );
    }

    render(<Owned />);

    // "Row 1" matches Row 1, 10–19 and 100–120: 32 rows, the second page of 25 starts at Row 15.
    expect(screen.getByRole('searchbox', { name: 'Name' })).toHaveValue('Row 1');
    expect(screen.getByText('26–32 of 32')).toBeInTheDocument();
    expect(firstCell()).toHaveTextContent('Row 15');

    await user.click(screen.getByRole('button', { name: 'Previous page' }));

    expect(onViewChange).toHaveBeenLastCalledWith({
      filters: { name: 'Row 1' },
      sort: { columnId: 'count', direction: 'descending' },
      page: 0,
      pageSize: 25,
    });
    expect(firstCell()).toHaveTextContent('Row 120');
  });

  it('filters with a field the app draws, asking the app once per value, not per row', async () => {
    const user = userEvent.setup();
    const match = vi.fn((value: string) => {
      const min = Number(value);

      return Number.isNaN(min) ? null : (row: Row) => row.count >= min;
    });

    renderGrid({
      columns: [
        { id: 'name', label: 'Name', accessor: (row) => row.name },
        {
          id: 'count',
          label: 'At least',
          accessor: (row) => row.count,
          filter: {
            type: 'custom',
            render: (field) => (
              <input
                id={field.id}
                aria-labelledby={field.labelId}
                value={field.value}
                onChange={(event) => {
                  field.onChange(event.target.value);
                }}
              />
            ),
            match,
          },
        },
      ],
    });

    await user.type(screen.getByLabelText('At least'), '101');

    expect(await screen.findByText('1–20 of 20')).toBeInTheDocument();
    expect(match).toHaveBeenLastCalledWith('101');
    expect(match.mock.calls.length).toBeLessThan(20);
    // A value the app can't read doesn't hide anything.
    await user.clear(screen.getByLabelText('At least'));
    await user.type(screen.getByLabelText('At least'), 'x');
    expect(await screen.findByText('1–50 of 120')).toBeInTheDocument();
  });
});
