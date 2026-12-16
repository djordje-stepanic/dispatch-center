import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { VirtuosoMockContext } from 'react-virtuoso';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../../../common/i18n';
import type { IncidentsApi } from '../api/incidents-api';
import type { Incident } from '../model/incident';
import { IncidentsStore } from '../store/incidents-store';
import { IncidentEditor } from './incident-editor';
import { IncidentsTimeline } from './incidents-timeline';

// 2026-12-05 16:30 UTC is 08:30 in Seattle.
const now = Date.UTC(2026, 11, 5, 16, 30);

const carFire: Incident = {
  id: 'F260001',
  title: 'Car Fire',
  category: 'fire',
  address: '306 6th Ave S',
  time: now,
  location: null,
};

const aidResponse: Incident = {
  id: 'F260002',
  title: 'Aid Response',
  category: 'medical',
  address: '',
  // 23:10 the evening before in Seattle.
  time: Date.UTC(2026, 11, 5, 7, 10),
  location: null,
};

// jsdom has no layout, so the list is told how big the screen and the rows are.
function Sized({ children }: { children: ReactNode }) {
  return (
    <VirtuosoMockContext.Provider value={{ viewportHeight: 1000, itemHeight: 60 }}>
      {children}
    </VirtuosoMockContext.Provider>
  );
}

// Events open the incident panel, so the timeline lives inside the editor, like in the app.
function renderTimeline(store: IncidentsStore) {
  render(
    <IncidentEditor store={store}>
      <IncidentsTimeline store={store} />
    </IncidentEditor>,
    { wrapper: Sized },
  );
}

async function renderLoadedTimeline() {
  const created: Incident = {
    ...carFire,
    id: 'NEW-1',
    title: 'Rescue Elevator',
    category: 'rescue',
  };
  const api: IncidentsApi = {
    list: () =>
      Promise.resolve({ incidents: [carFire, aidResponse], timeZone: 'America/Los_Angeles' }),
    create: vi.fn(() => Promise.resolve(created)),
    update: vi.fn(),
  };
  const store = new IncidentsStore(api);

  renderTimeline(store);
  await act(() => store.load());

  return store;
}

describe('IncidentsTimeline', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the events by day, in the dispatch center time', async () => {
    await renderLoadedTimeline();

    expect(screen.getByRole('heading', { level: 2, name: 'Timeline' })).toBeInTheDocument();
    expect(screen.getByText('The newest 2 events, by day')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Today 1 event' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Yesterday 1 event' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Car Fire')).toBeInTheDocument();
    expect(screen.getByText('306 6th Ave S')).toBeInTheDocument();
    expect(screen.getByText('8:30 AM')).toBeInTheDocument();
    expect(screen.getByText('11:10 PM')).toBeInTheDocument();
  });

  it('shows a new incident in its day right after it is saved', async () => {
    const store = await renderLoadedTimeline();

    await act(() =>
      store.add({
        title: 'Rescue Elevator',
        category: 'rescue',
        address: '306 6th Ave S',
        time: now,
      }),
    );

    expect(screen.getByText('Rescue Elevator')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Today 2 events' })).toBeInTheDocument();
  });

  it('opens an event for editing with Enter, starting from its saved values', async () => {
    await renderLoadedTimeline();

    act(() => {
      screen.getByRole('button', { name: /Car Fire/ }).focus();
    });
    await userEvent.keyboard('{Enter}');

    const panel = screen.getByRole('dialog', { name: 'Edit incident' });

    expect(within(panel).getByRole('textbox', { name: 'Call type' })).toHaveValue('Car Fire');
  });

  it('shows the loading state until the data is there', () => {
    const store = new IncidentsStore({ list: vi.fn(), create: vi.fn(), update: vi.fn() });

    renderTimeline(store);

    expect(screen.getByRole('region', { name: 'Timeline' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading events…')).toBeInTheDocument();
  });
});
