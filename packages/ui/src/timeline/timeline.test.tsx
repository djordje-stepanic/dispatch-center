import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { VirtuosoMockContext } from 'react-virtuoso';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Timeline, type TimelineLabels, type TimelineProps } from './timeline';

interface Event {
  id: string;
  title: string;
  time: number;
}

const labels: TimelineLabels = {
  today: 'Today',
  yesterday: 'Yesterday',
  count: (count) => (count === 1 ? '1 event' : `${String(count)} events`),
  position: (position, count) => `${String(position)} of ${String(count)}`,
  loading: 'Loading events…',
  loadError: 'Could not load the events.',
  retry: 'Try again',
  empty: 'No events yet.',
};

// Noon on 5 December 2026 in Seattle.
const now = Date.UTC(2026, 11, 5, 20, 0);
const hour = 60 * 60 * 1000;

const events: Event[] = [
  { id: 'a', title: 'Car Fire', time: now - hour },
  { id: 'b', title: 'Aid Response', time: now - 2 * hour },
  { id: 'c', title: 'Medic Response', time: now - 24 * hour },
  { id: 'd', title: 'Brush Fire', time: Date.UTC(2026, 10, 30, 20, 0) },
  { id: 'e', title: 'Rescue Elevator', time: Date.UTC(2025, 11, 31, 20, 0) },
];

// jsdom has no layout, so the list is told how big the screen and the rows are.
function Sized({ children }: { children: ReactNode }) {
  return (
    <VirtuosoMockContext.Provider value={{ viewportHeight: 2000, itemHeight: 40 }}>
      {children}
    </VirtuosoMockContext.Provider>
  );
}

function renderTimeline(props: Partial<TimelineProps<Event>> = {}) {
  render(
    <Timeline
      items={events}
      getKey={(event) => event.id}
      getTime={(event) => event.time}
      renderItem={(event) => <p>{event.title}</p>}
      onSelect={vi.fn()}
      label="Timeline"
      labels={labels}
      timeZone="America/Los_Angeles"
      {...props}
    />,
    { wrapper: Sized },
  );
}

describe('Timeline', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('groups the events by day with the size of each day', () => {
    renderTimeline();
    const days = screen.getAllByRole('heading', { level: 3 }).map((day) => day.textContent);

    expect(days).toEqual([
      'Today 2 events',
      'Yesterday 1 event',
      'Monday, November 30 1 event',
      'Wednesday, December 31, 2025 1 event',
    ]);
    expect(screen.getByText('Car Fire')).toBeInTheDocument();
    expect(screen.getByText('Rescue Elevator')).toBeInTheDocument();
  });

  it('names the days in the language of the app', () => {
    renderTimeline({ locale: 'sr-Latn', labels: { ...labels, today: 'Danas' } });

    expect(screen.getByRole('heading', { name: /^Danas/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /^ponedeljak, 30\. novembar/ })).toBeInTheDocument();
  });

  it('is one Tab stop that lands on the newest event', async () => {
    render(<button type="button">Before</button>);
    renderTimeline();
    render(<button type="button">After</button>);

    await userEvent.click(screen.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Car Fire' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Car Fire' })).toHaveFocus();
  });

  it('moves event by event with up and down, and day by day with left and right', async () => {
    renderTimeline();
    act(() => {
      screen.getByRole('button', { name: 'Car Fire' }).focus();
    });

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Aid Response' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Medic Response' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Brush Fire' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('button', { name: 'Car Fire' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('button', { name: 'Rescue Elevator' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('button', { name: 'Car Fire' })).toHaveFocus();
  });

  it('tells a screen reader the day when focus comes into it, then only the position', async () => {
    render(<button type="button">Before</button>);
    renderTimeline();
    const live = screen.getByRole('region', { name: 'Timeline' }).querySelector('[aria-live]');

    await userEvent.click(screen.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    expect(live).toHaveTextContent('Today, 2 events, 1 of 2');
    await userEvent.keyboard('{ArrowDown}');
    expect(live).toHaveTextContent(/^2 of 2$/);
    await userEvent.keyboard('{ArrowDown}');
    expect(live).toHaveTextContent('Yesterday, 1 event, 1 of 1');
    await userEvent.keyboard('{ArrowRight}');
    expect(live).toHaveTextContent('Monday, November 30, 1 event, 1 of 1');

    // Back from outside, the day is said again.
    await userEvent.click(screen.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    expect(live).toHaveTextContent('Monday, November 30, 1 event, 1 of 1');
  });

  it('comes back to the last event it was on', async () => {
    render(<button type="button">Before</button>);
    renderTimeline();

    act(() => {
      screen.getByRole('button', { name: 'Car Fire' }).focus();
    });
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.click(screen.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Medic Response' })).toHaveFocus();
  });

  it('opens an event with Enter, Space or a click', async () => {
    vi.useRealTimers();
    const onSelect = vi.fn();

    renderTimeline({ onSelect });
    const brushFire = screen.getByRole('button', { name: 'Brush Fire' });

    await userEvent.click(brushFire);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenLastCalledWith(events[3]);
  });

  it('tells it is loading and shows placeholders', () => {
    renderTimeline({ status: 'loading' });

    expect(screen.getByRole('region', { name: 'Timeline' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading events…')).toBeInTheDocument();
    expect(screen.queryByText('Car Fire')).not.toBeInTheDocument();
  });

  it('shows the error and loads again on retry', async () => {
    vi.useRealTimers();
    const onRetry = vi.fn();

    renderTimeline({ status: 'error', onRetry });

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the events.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('says when there are no events', () => {
    renderTimeline({ items: [] });

    expect(screen.getByText('No events yet.')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
