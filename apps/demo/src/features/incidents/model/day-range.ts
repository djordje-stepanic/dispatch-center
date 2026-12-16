import { fromZonedInput } from './zoned-time';

// The time filter keeps two days, "2026-12-01/2026-12-05" (an ISO 8601 interval), and means
// whole days on the dispatch center's clock: from the first midnight to the midnight after
// the last day. Days are not always 24 hours long, daylight saving changes make 23 or 25.

const pattern = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/;

function nextDay(day: string) {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10);
}

/** UTC milliseconds where the range starts and where it stops (not included), or null. */
export function dayRangeBounds(value: string, timeZone: string) {
  const match = pattern.exec(value);

  if (!match) {
    return null;
  }

  const [, first = '', last = ''] = match;
  const start = fromZonedInput(`${first}T00:00`, timeZone);
  const end = fromZonedInput(`${nextDay(last)}T00:00`, timeZone);

  return start !== null && end !== null && start < end ? { start, end } : null;
}

/** "YYYY-MM-DD" of a moment on the dispatch center's clock. */
export function zonedDay(time: number, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(time);
}
