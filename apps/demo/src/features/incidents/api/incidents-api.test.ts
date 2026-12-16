import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createMockIncidentsApi } from './incidents-api';

const snapshot = {
  fetchedAt: '2026-12-05T16:00:00.000Z',
  timeZone: 'America/Los_Angeles',
  types: ['Aid Response', 'Car Fire'],
  places: [['306 6th Ave S', 47.59998, -122.32636]],
  incidents: { id: ['F2', 'F1'], type: [1, 0], place: [0, 0], time: [200, 100] },
};

const fetchMock = vi.fn<typeof fetch>();

function api() {
  return createMockIncidentsApi({ snapshotUrl: '/data/incidents.json', latency: 0 });
}

describe('mock incidents API', () => {
  beforeEach(() => {
    fetchMock.mockImplementation(() => Promise.resolve(Response.json(snapshot)));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  it('lists the incidents from the snapshot, newest first', async () => {
    const result = await api().list();

    expect(result.timeZone).toBe('America/Los_Angeles');
    expect(result.incidents.map((item) => item.id)).toEqual(['F2', 'F1']);
    expect(fetchMock).toHaveBeenCalledWith('/data/incidents.json');
  });

  it('downloads the snapshot only once', async () => {
    const incidentsApi = api();

    await incidentsApi.list();
    await incidentsApi.list();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('creates an incident with a new id', async () => {
    const incidentsApi = api();
    const created = await incidentsApi.create({
      title: 'Car Fire',
      category: 'fire',
      address: 'Pike St',
      time: 150_000,
    });

    expect(created).toMatchObject({ title: 'Car Fire', category: 'fire', location: null });
    expect(created.id).not.toBe('');
    const { incidents } = await incidentsApi.list();

    expect(incidents.map((item) => item.id)).toEqual(['F2', created.id, 'F1']);
  });

  it('updates an incident and keeps the list in time order', async () => {
    const incidentsApi = api();
    const updated = await incidentsApi.update('F1', {
      title: 'Aid Response',
      category: 'rescue',
      address: 'Pike St',
      time: 300_000,
    });

    // The location isn't in the form, so it stays as it was.
    expect(updated).toEqual({
      id: 'F1',
      title: 'Aid Response',
      category: 'rescue',
      address: 'Pike St',
      time: 300_000,
      location: { lat: 47.59998, lon: -122.32636 },
    });
    const { incidents } = await incidentsApi.list();

    expect(incidents.map((item) => item.id)).toEqual(['F1', 'F2']);
  });

  it('rejects an update of an unknown incident', async () => {
    await expect(
      api().update('missing', {
        title: 'Aid Response',
        category: 'medical',
        address: '',
        time: 0,
      }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('fails on an HTTP error and tries again on the next call', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    const incidentsApi = api();

    await expect(incidentsApi.list()).rejects.toThrow('HTTP 503');
    await expect(incidentsApi.list()).resolves.toMatchObject({ timeZone: 'America/Los_Angeles' });
  });
});
