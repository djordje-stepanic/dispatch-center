import { describe, expect, it } from 'vitest';
import snapshotFile from '../../../../public/data/incidents.json?raw';
import { decodeSnapshot, SnapshotError } from './snapshot';

const snapshot = {
  source: { name: 'Seattle Real Time Fire 911 Calls', url: '', license: 'Public Domain' },
  fetchedAt: '2026-12-05T16:00:00.000Z',
  timeZone: 'America/Los_Angeles',
  types: ['Aid Response', 'Car Fire'],
  places: [
    ['306 6th Ave S', 47.59998, -122.32636],
    ['Pike St', null, null],
  ],
  incidents: {
    id: ['F2', 'F1'],
    type: [1, 0],
    place: [0, 1],
    time: [1796485920, 1796482800],
  },
};

describe('decodeSnapshot', () => {
  it('turns columns into incidents', () => {
    const result = decodeSnapshot(snapshot);

    expect(result.fetchedAt).toBe('2026-12-05T16:00:00.000Z');
    expect(result.timeZone).toBe('America/Los_Angeles');
    expect(result.incidents).toEqual([
      {
        id: 'F2',
        title: 'Car Fire',
        category: 'fire',
        address: '306 6th Ave S',
        location: { lat: 47.59998, lon: -122.32636 },
        time: 1796485920000,
      },
      {
        id: 'F1',
        title: 'Aid Response',
        category: 'medical',
        address: 'Pike St',
        location: null,
        time: 1796482800000,
      },
    ]);
  });

  it('rejects something that is not a snapshot', () => {
    expect(() => decodeSnapshot(null)).toThrow(SnapshotError);
    expect(() => decodeSnapshot({ incidents: [] })).toThrow(SnapshotError);
  });

  it('rejects columns of different lengths', () => {
    const broken = { ...snapshot, incidents: { ...snapshot.incidents, time: [1796485920] } };

    expect(() => decodeSnapshot(broken)).toThrow('different lengths');
  });

  it('rejects a row that points to a missing type or address', () => {
    const broken = { ...snapshot, incidents: { ...snapshot.incidents, place: [0, 7] } };

    expect(() => decodeSnapshot(broken)).toThrow('row 1');
  });
});

describe('the snapshot in the repo', () => {
  it('is valid and has the 100,000 rows the task asks for', () => {
    const { incidents } = decodeSnapshot(JSON.parse(snapshotFile));

    expect(incidents.length).toBeGreaterThanOrEqual(100_000);
    expect(new Set(incidents.map((incident) => incident.id)).size).toBe(incidents.length);
  });
});
