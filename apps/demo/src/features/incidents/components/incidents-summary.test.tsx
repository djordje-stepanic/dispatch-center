import { act, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { initI18n } from '../../../common/i18n';
import type { IncidentsApi } from '../api/incidents-api';
import { IncidentsStore } from '../store/incidents-store';
import { IncidentsSummary } from './incidents-summary';

const incident = {
  id: 'F1',
  title: 'Aid Response',
  category: 'medical',
  address: '',
  time: 10,
  location: null,
} as const;

function fakeApi(list: IncidentsApi['list']): IncidentsApi {
  return {
    list,
    create: (draft) => Promise.resolve({ ...incident, ...draft, id: 'F2' }),
    update: vi.fn(),
  };
}

describe('IncidentsSummary', () => {
  beforeAll(async () => {
    await initI18n('en');
  });

  it('says it is loading, then how many incidents there are', async () => {
    const store = new IncidentsStore(
      fakeApi(() => Promise.resolve({ incidents: [incident], timeZone: 'UTC' })),
    );
    render(<IncidentsSummary store={store} />);
    const loading = store.load();

    expect(screen.getByRole('status')).toHaveTextContent('Loading incidents…');
    await act(() => loading);
    expect(screen.getByRole('status')).toHaveTextContent('1 incident');

    await act(() => store.add({ title: 'Car Fire', address: '', time: 20 }));
    expect(screen.getByRole('status')).toHaveTextContent('2 incidents');
  });

  it('says when loading failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = new IncidentsStore(fakeApi(() => Promise.reject(new Error('offline'))));
    render(<IncidentsSummary store={store} />);

    await act(() => store.load());
    expect(screen.getByRole('status')).toHaveTextContent('Could not load incidents.');
  });
});
