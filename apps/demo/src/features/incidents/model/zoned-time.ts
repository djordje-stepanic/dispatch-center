// <input type="datetime-local"> works in the device's time zone, but the dispatch center
// works in its own (Seattle). These convert between a UTC time and the wall-clock text
// "2026-12-05T08:30" in a given time zone, without a date library.

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

function wallClock(time: number, timeZone: string) {
  const parts: Record<string, string> = {};
  for (const { type, value } of formatterFor(timeZone).formatToParts(time)) {
    parts[type] = value;
  }
  return parts;
}

/** UTC milliseconds to "YYYY-MM-DDTHH:mm" in the time zone. */
export function toZonedInput(time: number, timeZone: string): string {
  const { year, month, day, hour, minute } = wallClock(time, timeZone);
  return `${year ?? ''}-${month ?? ''}-${day ?? ''}T${hour ?? ''}:${minute ?? ''}`;
}

// How far the time zone is ahead of UTC at a moment, in milliseconds.
function offsetAt(time: number, timeZone: string) {
  const { year, month, day, hour, minute } = wallClock(time, timeZone);
  const asUtc = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  );
  return asUtc - Math.floor(time / 60_000) * 60_000;
}

const pattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** "YYYY-MM-DDTHH:mm" in the time zone to UTC milliseconds, or null if it is not a real time. */
export function fromZonedInput(value: string, timeZone: string): number | null {
  const match = pattern.exec(value);
  if (!match) {
    return null;
  }
  const [year, month, day, hour, minute] = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  // Date.UTC rolls over (Feb 30 becomes Mar 2), so check that nothing moved.
  if (new Date(wall).toISOString().slice(0, 16) !== value) {
    return null;
  }
  // Guess with the offset at that wall time, then correct once around a daylight saving change.
  const guess = wall - offsetAt(wall, timeZone);
  const offset = offsetAt(guess, timeZone);
  return wall - offset;
}
