import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../common/i18n';
import { Workspace } from './workspace';

function onPhone(matches: boolean) {
  vi.spyOn(globalThis, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
}

// Stands in for the table: state that must survive a switch.
function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button
      type="button"
      onClick={() => {
        setCount(count + 1);
      }}
    >
      Clicked {count}
    </button>
  );
}

function renderWorkspace() {
  render(<Workspace table={<Counter />} timeline={<p>Events</p>} />);
}

describe('Workspace', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the table and the timeline together on larger screens', () => {
    onPhone(false);
    renderWorkspace();

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clicked 0' })).toBeVisible();
    expect(screen.getByText('Events')).toBeVisible();
  });

  it('shows one at a time as tabs on a phone, and keeps the state of the hidden one', async () => {
    onPhone(true);
    const user = userEvent.setup();

    renderWorkspace();

    const tableTab = screen.getByRole('tab', { name: 'Table' });

    expect(screen.getByRole('tablist', { name: 'View' })).toBeInTheDocument();
    expect(tableTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Table' })).toBeVisible();
    expect(screen.queryByText('Events')).not.toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Clicked 0' }));
    await user.click(screen.getByRole('tab', { name: 'Timeline' }));

    expect(screen.getByRole('tabpanel', { name: 'Timeline' })).toHaveTextContent('Events');
    expect(tableTab).toHaveAttribute('aria-selected', 'false');

    await user.click(tableTab);

    expect(screen.getByRole('button', { name: 'Clicked 1' })).toBeVisible();
  });

  it('moves between the tabs with the arrows, Home and End, as one Tab stop', async () => {
    onPhone(true);
    const user = userEvent.setup();

    renderWorkspace();

    await user.tab();
    expect(screen.getByRole('tab', { name: 'Table' })).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Timeline' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Table' })).toHaveFocus();

    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Timeline' })).toHaveFocus();

    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Table' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('tabindex', '-1');

    // The next Tab goes into the panel, not to the other tab.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Clicked 0' })).toHaveFocus();
  });
});
