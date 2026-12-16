import { describe, expect, it } from 'vitest';
import { buildSnapshot, seattleTimeToUtc } from './snapshot.ts';

describe('seattleTimeToUtc', () => {
  it('uses Pacific Standard Time in winter (UTC-8)', () => {
    expect(new Date(seattleTimeToUtc('2026-12-05T07:52:00.000')).toISOString()).toBe(
      '2026-12-05T15:52:00.000Z',
    );
  });

  it('picks the right instant in the hour that repeats when clocks go back', () => {
    // 1 Nov 2026: 01:30 happens first in daylight time (08:30Z), then in standard time (09:30Z).
    expect(new Date(seattleTimeToUtc('2026-11-01T01:30:00')).toISOString()).toBe(
      '2026-11-01T09:30:00.000Z',
    );
    const newerRow = Date.parse('2026-11-01T09:10:00Z');

    expect(new Date(seattleTimeToUtc('2026-11-01T01:30:00', newerRow)).toISOString()).toBe(
      '2026-11-01T08:30:00.000Z',
    );
  });

  it('uses Pacific Daylight Time in summer (UTC-7)', () => {
    expect(new Date(seattleTimeToUtc('2026-07-01T12:00:00.000')).toISOString()).toBe(
      '2026-07-01T19:00:00.000Z',
    );
  });
});

describe('buildSnapshot', () => {
  const fetchedAt = new Date('2026-12-05T16:00:00Z');

  it('stores repeated types and addresses once', () => {
    const snapshot = buildSnapshot(
      [
        {
          incident_number: 'F3',
          type: 'Aid Response',
          address: '1st Ave',
          datetime: '2026-12-05T07:00:00',
        },
        {
          incident_number: 'F2',
          type: 'Car Fire',
          address: '2nd Ave',
          datetime: '2026-12-05T06:00:00',
        },
        {
          incident_number: 'F1',
          type: 'Aid Response',
          address: '1st Ave',
          datetime: '2026-12-05T05:00:00',
        },
      ],
      fetchedAt,
    );

    expect(snapshot.types).toEqual(['Aid Response', 'Car Fire']);
    expect(snapshot.places.map(([address]) => address)).toEqual(['1st Ave', '2nd Ave']);
    expect(snapshot.incidents).toEqual({
      id: ['F3', 'F2', 'F1'],
      type: [0, 1, 0],
      place: [0, 1, 0],
      time: [1796482800, 1796479200, 1796475600],
    });
    expect(snapshot.fetchedAt).toBe('2026-12-05T16:00:00.000Z');
  });

  it('rounds coordinates and fills them from another call to the same address', () => {
    const snapshot = buildSnapshot(
      [
        {
          incident_number: 'F2',
          type: 'Aid Response',
          address: 'Pike St',
          datetime: '2026-12-05T07:00:00',
        },
        {
          incident_number: 'F1',
          type: 'Aid Response',
          address: 'Pike St',
          datetime: '2026-12-05T06:00:00',
          latitude: '47.6097123',
          longitude: '-122.3331987',
        },
      ],
      fetchedAt,
    );

    expect(snapshot.places).toEqual([['Pike St', 47.60971, -122.3332]]);
  });

  it('skips rows without an id or a time, and system test rows', () => {
    const snapshot = buildSnapshot(
      [
        { type: 'Aid Response', datetime: '2026-12-05T07:00:00' },
        { incident_number: 'F1' },
        { incident_number: 'F2', type: 'TEST - MIS TEST', datetime: '2026-12-05T07:00:00' },
      ],
      fetchedAt,
    );

    expect(snapshot.incidents.id).toEqual([]);
  });

  it('keeps a call only once when it shows up on two pages', () => {
    const row = { incident_number: 'F1', type: 'Aid Response', datetime: '2026-12-05T07:00:00' };

    expect(buildSnapshot([row, row], fetchedAt).incidents.id).toEqual(['F1']);
  });

  it('does not share one place between calls without an address', () => {
    const snapshot = buildSnapshot(
      [
        {
          incident_number: 'F2',
          datetime: '2026-12-05T07:00:00',
          latitude: '47.61',
          longitude: '-122.33',
        },
        {
          incident_number: 'F1',
          datetime: '2026-12-05T06:00:00',
          latitude: '47.52',
          longitude: '-122.27',
        },
      ],
      fetchedAt,
    );

    expect(snapshot.places).toEqual([
      ['Unknown address', 47.61, -122.33],
      ['Unknown address', 47.52, -122.27],
    ]);
  });

  it('keeps latitude and longitude together', () => {
    const snapshot = buildSnapshot(
      [
        {
          incident_number: 'F1',
          address: '1st Ave',
          datetime: '2026-12-05T07:00:00',
          latitude: '47.6',
        },
      ],
      fetchedAt,
    );

    expect(snapshot.places).toEqual([['1st Ave', null, null]]);
  });

  it('stops at the limit', () => {
    const rows = ['F3', 'F2', 'F1'].map((id) => ({
      incident_number: id,
      type: 'Aid Response',
      datetime: '2026-12-05T07:00:00',
    }));

    expect(buildSnapshot(rows, fetchedAt, 2).incidents.id).toEqual(['F3', 'F2']);
  });
});
