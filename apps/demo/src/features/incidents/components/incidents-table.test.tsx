import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18next from 'i18next';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../../../common/i18n';
import type { IncidentsApi } from '../api/incidents-api';
import type { Incident } from '../model/incident';
import { IncidentsStore } from '../store/incidents-store';
import { IncidentEditor } from './incident-editor';
import { IncidentsTable } from './incidents-table';

// The rows open the incident panel, so the table lives inside the editor, like in the app.
function renderTable(store: IncidentsStore) {
  render(
    <IncidentEditor store={store}>
      <IncidentsTable store={store} />
    </IncidentEditor>,
  );
}

const incident: Incident = {
  id: 'F260001',
  title: 'Car Fire',
  category: 'fire',
  address: '306 6th Ave S',
  // 2026-12-05 16:30 UTC is 08:30 in Seattle.
  time: Date.UTC(2026, 11, 5, 16, 30),
  location: null,
};

async function renderLoadedTable() {
  const api: IncidentsApi = {
    list: () => Promise.resolve({ incidents: [incident], timeZone: 'America/Los_Angeles' }),
    create: vi.fn(),
    update: vi.fn(),
  };
  const store = new IncidentsStore(api);

  renderTable(store);
  await act(() => store.load());
}

const cells = () => within(screen.getAllByRole('row')[1] ?? document.body).getAllByRole('cell');

describe('IncidentsTable', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  afterEach(async () => {
    await i18next.changeLanguage('en');
  });

  it('shows the loading state until the data is there', () => {
    const store = new IncidentsStore({ list: vi.fn(), create: vi.fn(), update: vi.fn() });

    renderTable(store);

    expect(screen.getByRole('table', { name: 'Incidents' })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('loads again after an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const list = vi
      .fn<IncidentsApi['list']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ incidents: [incident], timeZone: 'UTC' });
    const store = new IncidentsStore({ list, create: vi.fn(), update: vi.fn() });

    renderTable(store);
    await act(() => store.load());

    expect(screen.getByRole('alert')).toHaveTextContent("Couldn't load the data.");
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Car Fire')).toBeInTheDocument();
  });

  it('shows incidents with the time in the dispatch center time zone', async () => {
    await renderLoadedTable();

    expect(screen.getByRole('table', { name: 'Incidents' })).toBeInTheDocument();
    expect(cells().map((cell) => cell.textContent)).toEqual([
      'Dec 5, 2026, 8:30 AM',
      'Car Fire',
      'Fire',
      '306 6th Ave S',
      'F260001',
      '',
    ]);
  });

  it('follows the language', async () => {
    await i18next.changeLanguage('sr-Latn');
    await renderLoadedTable();

    expect(screen.getByRole('columnheader', { name: 'Vreme' })).toBeInTheDocument();
    expect(cells()[0]).toHaveTextContent('5. 12. 2026. 08:30');
    expect(cells()[2]).toHaveTextContent('Požar');
    expect(screen.getByText('1–1 od 1')).toBeInTheDocument();
  });
});
