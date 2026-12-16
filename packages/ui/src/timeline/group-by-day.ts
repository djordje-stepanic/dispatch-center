export interface DayGroup {
  /** Calendar day in the time zone, e.g. "2026-12-05". */
  day: string;
  count: number;
}

// Time zones are offset by whole quarter hours, so midnight always falls on one.
// The day is looked up once per quarter hour: a month of events needs about 3,000 lookups
// instead of one per event.
const quarterHour = 15 * 60 * 1000;

/** Gives the calendar day of a time in the zone, e.g. "2026-12-05". */
export function dayKeyIn(timeZone: string) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const cache = new Map<number, string>();

  return (time: number) => {
    const bucket = Math.floor(time / quarterHour);
    let day = cache.get(bucket);

    if (day === undefined) {
      const parts = Object.fromEntries(
        format.formatToParts(bucket * quarterHour).map((part) => [part.type, part.value]),
      );

      day = `${String(parts.year)}-${String(parts.month)}-${String(parts.day)}`;
      cache.set(bucket, day);
    }

    return day;
  };
}

/** The day before, e.g. "2026-12-04" for "2026-12-05". */
export function previousDay(day: string) {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, date - 1)).toISOString().slice(0, 10);
}

/**
 * The items come sorted by time, so each run of items from the same day is one group.
 * One pass, no sorting, the order of the items stays as it is.
 */
export function groupByDay<T>(
  items: readonly T[],
  getTime: (item: T) => number,
  timeZone: string,
): DayGroup[] {
  const dayOf = dayKeyIn(timeZone);
  const groups: DayGroup[] = [];
  let current: DayGroup | undefined;

  for (const item of items) {
    const day = dayOf(getTime(item));

    if (current?.day === day) {
      current.count += 1;
      continue;
    }

    current = { day, count: 1 };
    groups.push(current);
  }

  return groups;
}
