import { describe, expect, it } from 'vitest';
import { dayKeyIn, groupByDay, previousDay } from './group-by-day';

const seattle = 'America/Los_Angeles';
const time = (event: { time: number }) => event.time;

describe('dayKeyIn', () => {
  it('gives the calendar day in the time zone, not in UTC', () => {
    // 2026-12-06 05:00 UTC is still the evening of 5 December in Seattle.
    const evening = Date.UTC(2026, 11, 6, 5, 0);

    expect(dayKeyIn(seattle)(evening)).toBe('2026-12-05');
    expect(dayKeyIn('UTC')(evening)).toBe('2026-12-06');
  });

  it('works for zones that are off by half an hour', () => {
    // Midnight in India is 18:30 UTC the day before.
    expect(dayKeyIn('Asia/Kolkata')(Date.UTC(2026, 11, 5, 18, 29))).toBe('2026-12-05');
    expect(dayKeyIn('Asia/Kolkata')(Date.UTC(2026, 11, 5, 18, 30))).toBe('2026-12-06');
  });
});

describe('previousDay', () => {
  it('goes back over the end of a month and a year', () => {
    expect(previousDay('2026-12-05')).toBe('2026-12-04');
    expect(previousDay('2026-03-01')).toBe('2026-02-28');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
  });
});

describe('groupByDay', () => {
  it('puts each run of events from the same day in one group, in the given order', () => {
    const events = [
      { time: Date.UTC(2026, 11, 6, 3, 0) },
      { time: Date.UTC(2026, 11, 5, 20, 0) },
      { time: Date.UTC(2026, 11, 5, 9, 0) },
      { time: Date.UTC(2026, 11, 4, 23, 0) },
    ];

    expect(groupByDay(events, time, seattle)).toEqual([
      { day: '2026-12-05', count: 3 },
      { day: '2026-12-04', count: 1 },
    ]);
  });

  it('starts a new day at midnight in the time zone', () => {
    // 07:59 and 08:00 UTC are 23:59 and 00:00 in Seattle in winter.
    const events = [{ time: Date.UTC(2026, 11, 5, 8, 0) }, { time: Date.UTC(2026, 11, 5, 7, 59) }];

    expect(groupByDay(events, time, seattle).map((group) => group.day)).toEqual([
      '2026-12-05',
      '2026-12-04',
    ]);
  });

  it('has no groups without events', () => {
    expect(groupByDay([], time, seattle)).toEqual([]);
  });
});
