import { categorize, type Incident } from '../model/incident';

interface IncidentSnapshot {
  fetchedAt: string;
  /** Time zone of the dispatch center the data comes from. */
  timeZone: string;
  incidents: Incident[];
}

export class SnapshotError extends Error {
  override name = 'SnapshotError';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isArrayOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(check);
}

const isString = (item: unknown): item is string => typeof item === 'string';
const isNumber = (item: unknown): item is number => typeof item === 'number';

function decodePlace(value: unknown) {
  if (!Array.isArray(value) || typeof value[0] !== 'string') {
    throw new SnapshotError('Invalid place');
  }

  const [address, lat, lon] = value as [string, unknown, unknown];

  return {
    address,
    location: isNumber(lat) && isNumber(lon) ? { lat, lon } : null,
  };
}

// The snapshot is a file the app downloads, so it is external input: check the shape first.
export function decodeSnapshot(input: unknown): IncidentSnapshot {
  if (!isRecord(input) || !isRecord(input.incidents)) {
    throw new SnapshotError('Not an incident snapshot');
  }

  const { fetchedAt, timeZone, types, places } = input;
  const { id, type, place, time } = input.incidents;

  if (
    !isString(fetchedAt) ||
    !isString(timeZone) ||
    !isArrayOf(types, isString) ||
    !Array.isArray(places) ||
    !isArrayOf(id, isString) ||
    !isArrayOf(type, isNumber) ||
    !isArrayOf(place, isNumber) ||
    !isArrayOf(time, isNumber)
  ) {
    throw new SnapshotError('Snapshot has missing or invalid columns');
  }

  if (type.length !== id.length || place.length !== id.length || time.length !== id.length) {
    throw new SnapshotError('Snapshot columns have different lengths');
  }

  // Once per call type and per address, not once per row.
  const categories = types.map(categorize);
  const decodedPlaces = places.map(decodePlace);

  const incidents: Incident[] = [];

  for (const [row, incidentId] of id.entries()) {
    const typeIndex = type[row] ?? -1;
    const title = types[typeIndex];
    const category = categories[typeIndex];
    const where = decodedPlaces[place[row] ?? -1];
    const seconds = time[row];

    if (
      title === undefined ||
      category === undefined ||
      where === undefined ||
      seconds === undefined
    ) {
      throw new SnapshotError(`Invalid reference in row ${row}`);
    }

    incidents.push({
      id: incidentId,
      title,
      category,
      address: where.address,
      location: where.location,
      time: seconds * 1000,
    });
  }

  return { fetchedAt, timeZone, incidents };
}
