import { describe, expect, it } from 'vitest';
import { dayRangeBounds, zonedDay } from './day-range';

const seattle = 'America/Los_Angeles';

describe('day range', () => {
  it('covers whole days on the dispatch center clock, not UTC', () => {
    expect(dayRangeBounds('2026-12-01/2026-12-05', seattle)).toEqual({
      start: Date.UTC(2026, 11, 1, 8, 0),
      end: Date.UTC(2026, 11, 6, 8, 0),
    });
  });

  it('takes one day when both ends are the same', () => {
    expect(dayRangeBounds('2026-12-31/2026-12-31', seattle)).toEqual({
      start: Date.UTC(2026, 11, 31, 8, 0),
      end: Date.UTC(2027, 0, 1, 8, 0),
    });
  });

  it('knows that the day the clocks go back has 25 hours', () => {
    const bounds = dayRangeBounds('2026-11-01/2026-11-01', seattle);

    expect(bounds && (bounds.end - bounds.start) / 3_600_000).toBe(25);
  });

  it('ignores text that is not two real days in order', () => {
    expect(dayRangeBounds('', seattle)).toBeNull();
    expect(dayRangeBounds('2026-12-01', seattle)).toBeNull();
    expect(dayRangeBounds('2026-02-30/2026-03-01', seattle)).toBeNull();
    expect(dayRangeBounds('2026-12-05/2026-12-01', seattle)).toBeNull();
  });

  it('names the day of a moment in the time zone', () => {
    expect(zonedDay(Date.UTC(2026, 11, 5, 7, 0), seattle)).toBe('2026-12-04');
    expect(zonedDay(Date.UTC(2026, 11, 5, 8, 0), seattle)).toBe('2026-12-05');
  });
});
