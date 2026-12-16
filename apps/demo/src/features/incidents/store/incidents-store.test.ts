import { describe, expect, it, vi } from 'vitest';
import type { IncidentsApi } from '../api/incidents-api';
import type { Incident, IncidentDraft } from '../model/incident';
import { IncidentsStore } from './incidents-store';

function incident(id: string, time: number): Incident {
  return { id, title: 'Aid Response', category: 'medical', address: '', time, location: null };
}

const draft: IncidentDraft = { title: 'Car Fire', category: 'fire', address: 'Pike St', time: 25 };

function fakeApi(overrides: Partial<IncidentsApi> = {}): IncidentsApi {
  return {
    list: () =>
      Promise.resolve({
        incidents: [incident('c', 30), incident('b', 20), incident('a', 10)],
        timeZone: 'America/Los_Angeles',
      }),
    create: (value) => Promise.resolve({ ...incident('new', value.time), ...value }),
    update: (id, value) => Promise.resolve({ ...incident(id, value.time), ...value }),
    ...overrides,
  };
}

const ids = (list: readonly Incident[]) => list.map((item) => item.id);

describe('IncidentsStore', () => {
  it('loads incidents and the time zone', async () => {
    const store = new IncidentsStore(fakeApi());
    const loading = store.load();

    expect(store.status).toBe('loading');
    await loading;
    expect(store.status).toBe('ready');
    expect(ids(store.incidents)).toEqual(['c', 'b', 'a']);
    expect(store.timeZone).toBe('America/Los_Angeles');
  });

  it('shows an error when loading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = new IncidentsStore(fakeApi({ list: () => Promise.reject(new Error('offline')) }));

    await store.load();

    expect(store.status).toBe('error');
    expect(store.incidents).toEqual([]);
  });

  it('keeps the newest load when an older one finishes later', async () => {
    let finishFirst: (value: Awaited<ReturnType<IncidentsApi['list']>>) => void = () => {};
    const list = vi
      .fn<IncidentsApi['list']>()
      .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
      .mockResolvedValueOnce({ incidents: [incident('new', 1)], timeZone: 'UTC' });
    const store = new IncidentsStore(fakeApi({ list }));

    const first = store.load();

    await store.load();
    finishFirst({ incidents: [incident('old', 1)], timeZone: 'UTC' });
    await first;

    expect(ids(store.incidents)).toEqual(['new']);
  });

  it('adds an incident in time order and in a new array', async () => {
    const store = new IncidentsStore(fakeApi());

    await store.load();
    const before = store.incidents;

    await store.add(draft);

    expect(ids(store.incidents)).toEqual(['c', 'new', 'b', 'a']);
    expect(store.incidents).not.toBe(before);
  });

  it('moves an updated incident to its new time', async () => {
    const store = new IncidentsStore(fakeApi());

    await store.load();

    await store.update('a', { ...draft, time: 40 });

    expect(ids(store.incidents)).toEqual(['a', 'c', 'b']);
  });

  it('leaves the list as it was when saving fails', async () => {
    const store = new IncidentsStore(
      fakeApi({ create: () => Promise.reject(new Error('Server error')) }),
    );

    await store.load();

    await expect(store.add(draft)).rejects.toThrow('Server error');
    expect(ids(store.incidents)).toEqual(['c', 'b', 'a']);
  });

  it('keeps the newest incidents in the timeline', async () => {
    const store = new IncidentsStore(fakeApi(), 2);

    await store.load();

    expect(ids(store.timeline)).toEqual(['c', 'b']);
    await store.add({ ...draft, time: 50 });
    expect(ids(store.timeline)).toEqual(['new', 'c']);
  });

  it('keeps an older incident in the timeline after it is added or edited', async () => {
    const store = new IncidentsStore(fakeApi(), 2);

    await store.load();

    await store.add({ ...draft, time: 5 });
    expect(ids(store.timeline)).toEqual(['c', 'b', 'new']);
    await store.update('c', { ...draft, time: 1 });
    expect(ids(store.timeline)).toEqual(['b', 'a', 'new', 'c']);
  });
});
