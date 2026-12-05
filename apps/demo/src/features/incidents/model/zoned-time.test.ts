import { describe, expect, it } from 'vitest';
import { fromZonedInput, toZonedInput } from './zoned-time';

const seattle = 'America/Los_Angeles';

describe('zoned time', () => {
  it('reads a Seattle wall-clock time in winter (UTC-8)', () => {
    expect(fromZonedInput('2026-12-05T08:30', seattle)).toBe(Date.UTC(2026, 11, 5, 16, 30));
  });

  it('reads a Seattle wall-clock time in summer (UTC-7)', () => {
    expect(fromZonedInput('2026-07-01T12:00', seattle)).toBe(Date.UTC(2026, 6, 1, 19, 0));
  });

  it('writes the wall-clock time for the input', () => {
    expect(toZonedInput(Date.UTC(2026, 11, 5, 16, 30), seattle)).toBe('2026-12-05T08:30');
    expect(toZonedInput(Date.UTC(2026, 11, 5, 7, 5), seattle)).toBe('2026-12-04T23:05');
  });

  it('goes both ways around the daylight saving changes', () => {
    for (const time of [Date.UTC(2026, 2, 8, 9, 59), Date.UTC(2026, 10, 1, 10, 30)]) {
      expect(fromZonedInput(toZonedInput(time, seattle), seattle)).toBe(time);
    }
  });

  it('rejects text that is not a real date and time', () => {
    expect(fromZonedInput('', seattle)).toBeNull();
    expect(fromZonedInput('2026-02-30T10:00', seattle)).toBeNull();
    expect(fromZonedInput('2026-12-05 08:30', seattle)).toBeNull();
    expect(fromZonedInput('2026-12-05T24:00', seattle)).toBeNull();
  });
});
