// Turns rows from the Seattle Open Data API into the compact snapshot the demo loads.

export interface SourceRow {
  incident_number?: string;
  type?: string;
  address?: string;
  datetime?: string;
  latitude?: string;
  longitude?: string;
}

// Latitude and longitude are both set or both null (see coordinates()).
type Place = [address: string, lat: number | null, lon: number | null];

export interface Snapshot {
  source: { name: string; url: string; license: string };
  fetchedAt: string;
  timeZone: string;
  /** Lookup tables: rows point to them by index, so repeated text is stored once. */
  types: string[];
  places: Place[];
  /** One array per column, newest first. Time is Unix seconds (UTC). */
  incidents: { id: string[]; type: number[]; place: number[]; time: number[] };
}

const seattleTimeZone = 'America/Los_Angeles';

// The API gives Seattle local time without an offset; Temporal handles daylight saving.
// When clocks go back, 01:00-01:59 happens twice. Rows come newest first, so we take the later
// of the two instants unless it would be newer than the row before.
export function seattleTimeToUtc(local: string, notAfter = Infinity): number {
  const dateTime = Temporal.PlainDateTime.from(local);
  const later = dateTime.toZonedDateTime(seattleTimeZone, { disambiguation: 'later' });

  if (later.epochMilliseconds <= notAfter) {
    return later.epochMilliseconds;
  }

  return dateTime.toZonedDateTime(seattleTimeZone, { disambiguation: 'earlier' }).epochMilliseconds;
}

function coordinates(row: SourceRow): [number, number] | [null, null] {
  const lat = Number(row.latitude);
  const lon = Number(row.longitude);

  if (!row.latitude || !row.longitude || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return [null, null];
  }

  return [Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5];
}

function indexOf(lookup: Map<string, number>, key: string, add: () => void): number {
  let index = lookup.get(key);

  if (index === undefined) {
    index = lookup.size;
    lookup.set(key, index);
    add();
  }

  return index;
}

export function buildSnapshot(rows: SourceRow[], fetchedAt: Date, limit = Infinity): Snapshot {
  const types: string[] = [];
  const places: Place[] = [];
  const typeIndex = new Map<string, number>();
  const placeIndex = new Map<string, number>();
  const incidents: Snapshot['incidents'] = { id: [], type: [], place: [], time: [] };
  // The feed is live: a call that arrives between two pages shifts rows, so one can come twice.
  const seen = new Set<string>();
  let previousTime = Infinity;

  for (const row of rows) {
    if (incidents.id.length >= limit) {
      break;
    }

    const type = row.type?.trim() || 'Unknown';

    // "TEST - MIS TEST" rows are the city's own system tests, not real calls.
    if (
      !row.incident_number ||
      !row.datetime ||
      seen.has(row.incident_number) ||
      /^TEST\b/i.test(type)
    ) {
      continue;
    }

    seen.add(row.incident_number);

    const [lat, lon] = coordinates(row);
    const address = row.address?.trim() || undefined;
    // Calls without an address must not share one place, or they would share coordinates.
    const key = address ?? `unknown ${lat} ${lon}`;
    const place = indexOf(placeIndex, key, () =>
      places.push([address ?? 'Unknown address', lat, lon]),
    );
    // Some rows have no coordinates; take them from another call to the same address.
    const known = places[place];

    if (known && known[1] === null && lat !== null) {
      places[place] = [known[0], lat, lon];
    }

    const time = seattleTimeToUtc(row.datetime, previousTime);

    previousTime = time;

    incidents.id.push(row.incident_number);
    incidents.type.push(indexOf(typeIndex, type, () => types.push(type)));
    incidents.place.push(place);
    incidents.time.push(Math.round(time / 1000));
  }

  return {
    source: {
      name: 'Seattle Real Time Fire 911 Calls',
      url: 'https://data.seattle.gov/d/kzjm-xkqj',
      license: 'Public Domain',
    },
    fetchedAt: fetchedAt.toISOString(),
    timeZone: seattleTimeZone,
    types,
    places,
    incidents,
  };
}
