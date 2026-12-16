import type { Incident } from './incident';

// Lists are kept newest first and never changed in place. A new array on every change
// is what MobX (observableRef) and memoized components compare, and copying 100k
// references takes about a millisecond.

function insertIndex(list: readonly Incident[], time: number) {
  // Binary search, so adding to 100k rows doesn't sort them again.
  let low = 0;
  let high = list.length;

  while (low < high) {
    const middle = (low + high) >>> 1;

    if ((list[middle]?.time ?? 0) >= time) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
}

export function insertByTime(list: readonly Incident[], incident: Incident): Incident[] {
  const index = insertIndex(list, incident.time);

  return [...list.slice(0, index), incident, ...list.slice(index)];
}

// An edit can change the time, so the incident may move to a new place.
export function replaceById(list: readonly Incident[], incident: Incident): Incident[] {
  return insertByTime(
    list.filter((item) => item.id !== incident.id),
    incident,
  );
}
