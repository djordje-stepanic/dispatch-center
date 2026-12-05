import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../../../common/i18n';
import type { IncidentsApi } from '../api/incidents-api';
import type { Incident } from '../model/incident';
import { IncidentsStore } from '../store/incidents-store';
import { NewIncident } from './new-incident';

function setup(create: IncidentsApi['create']) {
  const api: IncidentsApi = {
    list: () => Promise.resolve({ incidents: [], timeZone: 'America/Los_Angeles' }),
    create,
    update: vi.fn(),
  };
  const store = new IncidentsStore(api);
  render(<NewIncident store={store} />);
  return store;
}

const saved = (draft: Parameters<IncidentsApi['create']>[0]): Promise<Incident> =>
  Promise.resolve({ ...draft, id: 'NEW-1', category: 'fire', location: null });

describe('NewIncident', () => {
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
    expect(within(dialog).getByLabelText('Time')).toHaveAccessibleDescription(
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
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Address (optional)' }),
      ' 306 6th Ave S ',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Incident added: Car Fire');
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Car Fire', address: '306 6th Ave S' }),
    );
    expect(store.incidents).toHaveLength(1);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('keeps the form open with the values when saving fails', async () => {
    const store = setup(() => Promise.reject(new Error('offline')));
    await act(() => store.load());
    await userEvent.click(screen.getByRole('button', { name: 'New incident' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Call type' }), 'Car Fire');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't save the incident.");
    expect(screen.getByRole('textbox', { name: 'Call type' })).toHaveValue('Car Fire');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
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
});
