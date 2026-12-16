import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../../../common/i18n';
import type { IncidentsApi } from '../api/incidents-api';
import type { Incident } from '../model/incident';
import { IncidentsStore } from '../store/incidents-store';
import { IncidentEditor, NewIncidentButton } from './incident-editor';
import { IncidentsTable } from './incidents-table';

function setup(create: IncidentsApi['create']) {
  const api: IncidentsApi = {
    list: () => Promise.resolve({ incidents: [], timeZone: 'America/Los_Angeles' }),
    create,
    update: vi.fn(),
  };
  const store = new IncidentsStore(api);

  render(
    <IncidentEditor store={store}>
      <NewIncidentButton store={store} />
    </IncidentEditor>,
  );

  return store;
}

const carFire: Incident = {
  id: 'F260001',
  title: 'Car Fire',
  category: 'fire',
  address: '306 6th Ave S',
  // 2026-12-05 16:30 UTC is 08:30 in Seattle.
  time: Date.UTC(2026, 11, 5, 16, 30),
  location: null,
};

async function setupTable(update: IncidentsApi['update']) {
  const api: IncidentsApi = {
    list: () => Promise.resolve({ incidents: [carFire], timeZone: 'America/Los_Angeles' }),
    create: vi.fn(),
    update,
  };
  const store = new IncidentsStore(api);

  render(
    <IncidentEditor store={store}>
      <IncidentsTable store={store} />
    </IncidentEditor>,
  );
  await act(() => store.load());

  return store;
}

const saved = (draft: Parameters<IncidentsApi['create']>[0]): Promise<Incident> =>
  Promise.resolve({ ...draft, id: 'NEW-1', location: null });

describe('IncidentEditor', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  it('waits for the data before it can add an incident', async () => {
    const store = setup(saved);
    const button = screen.getByRole('button', { name: 'New incident' });

    expect(button).toBeDisabled();
    await act(() => store.load());
    expect(button).toBeEnabled();
  });

  it('opens the form with the call type focused and the time in the dispatch center zone', async () => {
    const store = setup(saved);

    await act(() => store.load());

    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));

    const dialog = screen.getByRole('dialog', { name: 'New incident' });

    expect(within(dialog).getByRole('textbox', { name: 'Call type' })).toHaveFocus();
    expect(await within(dialog).findByRole('group', { name: 'Time' })).toHaveAccessibleDescription(
      /Dispatch center time \(Pacific (Standard|Daylight) Time\)/,
    );
  });

  it('shows what is missing and focuses it', async () => {
    const store = setup(saved);

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    const title = screen.getByRole('textbox', { name: 'Call type' });

    expect(title).toHaveFocus();
    expect(title).toHaveAccessibleDescription(/Enter the call type/);
  });

  it('saves, closes the panel and says so', async () => {
    const create = vi.fn(saved);
    const store = setup(create);

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));

    await userEvent.type(screen.getByRole('textbox', { name: 'Call type' }), 'Car Fire');
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveDisplayValue('Fire');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Address (optional)' }),
      ' 306 6th Ave S ',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Incident added: Car Fire');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Car Fire', category: 'fire', address: '306 6th Ave S' }),
    );
    expect(store.incidents).toHaveLength(1);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('fills in the category from the call type until the user picks one', async () => {
    const create = vi.fn(saved);
    const store = setup(create);

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));
    const title = screen.getByRole('textbox', { name: 'Call type' });
    const category = screen.getByRole('combobox', { name: 'Category' });

    expect(category).toHaveAccessibleDescription(
      'Filled in from the call type. You can change it.',
    );

    await userEvent.type(title, 'Aid Response');
    expect(category).toHaveDisplayValue('Medical');

    await userEvent.selectOptions(category, 'Rescue');
    await userEvent.type(title, ' Yellow');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Aid Response Yellow', category: 'rescue' }),
    );
  });

  it('keeps the form open with the values when saving fails, and reports the error', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = setup(() => Promise.reject(new Error('offline')));

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Call type' }), 'Car Fire');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save the incident.");
    expect(screen.getByRole('textbox', { name: 'Call type' })).toHaveValue('Car Fire');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(log).toHaveBeenCalledWith('[save incident]', new Error('offline'));
  });

  it('says so when a save fails after the panel was closed', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let fail: (error: Error) => void = () => {};
    const store = setup(() => new Promise((_, reject) => (fail = reject)));

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Call type' }), 'Car Fire');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    // Closed while it saves, then the save fails.
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    act(() => {
      fail(new Error('offline'));
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Not saved: Car Fire. Please try again.',
    );
    expect(store.incidents).toHaveLength(0);
    await waitFor(() => {
      expect(log).toHaveBeenCalledWith('[save incident]', new Error('offline'));
    });
  });

  it('cancels without adding anything', async () => {
    const create = vi.fn(saved);
    const store = setup(create);

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('leaves a newer form open when an earlier save finishes', async () => {
    let finish: (incident: Incident) => void = () => {};
    const store = setup(() => new Promise((resolve) => (finish = resolve)));

    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Call type' }), 'Car Fire');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    // Closed while it saves, then a new form is opened.
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));
    act(() => {
      finish({ ...carFire, id: 'NEW-1' });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Incident added: Car Fire');
    // Let the panel finish closing, if it were going to.
    await act(async () => {});
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Call type' })).toHaveValue('');
  });

  it('edits an incident from its row, starting from the saved values', async () => {
    const update = vi.fn((id: string, draft: Parameters<IncidentsApi['update']>[1]) =>
      Promise.resolve({ ...draft, id, location: null }),
    );
    const store = await setupTable(update);

    await userEvent.click(screen.getByRole('button', { name: 'Edit incident F260001' }));

    const dialog = screen.getByRole('dialog', { name: 'Edit incident' });
    const title = within(dialog).getByRole('textbox', { name: 'Call type' });

    expect(title).toHaveValue('Car Fire');
    expect(within(dialog).getByRole('combobox', { name: 'Category' })).toHaveDisplayValue('Fire');
    expect(await within(dialog).findByRole('group', { name: 'Time' })).toHaveTextContent(
      /12\/05\/2026, \W*08:30\W* AM/,
    );
    expect(within(dialog).getByRole('textbox', { name: 'Address (optional)' })).toHaveValue(
      '306 6th Ave S',
    );

    await userEvent.clear(title);
    await userEvent.type(title, 'Brush Fire');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Incident updated: Brush Fire');
    expect(update).toHaveBeenCalledWith('F260001', {
      title: 'Brush Fire',
      category: 'fire',
      time: carFire.time,
      address: '306 6th Ave S',
    });
    expect(store.incidents.map((incident) => incident.title)).toEqual(['Brush Fire']);
    expect(screen.getByRole('cell', { name: 'Brush Fire' })).toBeInTheDocument();
  });

  it('leaves the incident as it was when the edit is cancelled', async () => {
    const update = vi.fn<IncidentsApi['update']>();
    const store = await setupTable(update);

    await userEvent.click(screen.getByRole('button', { name: 'Edit incident F260001' }));

    await userEvent.type(screen.getByRole('textbox', { name: 'Call type' }), ' 2');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(update).not.toHaveBeenCalled();
    expect(store.incidents[0]?.title).toBe('Car Fire');
  });
});
