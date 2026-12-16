// Downloads the newest 100,000 Seattle Fire 911 calls and saves them as the demo snapshot.
// Run with: pnpm fetch-data
import { mkdir, writeFile } from 'node:fs/promises';
import { buildSnapshot, type SourceRow } from './snapshot.ts';

const endpoint = 'https://data.seattle.gov/resource/kzjm-xkqj.json';
const wanted = 100_000;
// A few rows are skipped (system tests), so fetch a little more than needed.
const toFetch = wanted + 1_000;
const pageSize = 50_000;
const output = new URL('../apps/demo/public/data/incidents.json', import.meta.url);

async function fetchPage(offset: number, limit: number): Promise<SourceRow[]> {
  const params = new URLSearchParams({
    $select: 'incident_number,type,address,datetime,latitude,longitude',
    $order: 'datetime DESC, incident_number DESC',
    $limit: String(limit),
    $offset: String(offset),
  });
  const response = await fetch(`${endpoint}?${params}`);

  if (!response.ok) {
    throw new Error(`Seattle Open Data API: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as SourceRow[];
}

let rows: SourceRow[] = [];

while (rows.length < toFetch) {
  const page = await fetchPage(rows.length, Math.min(pageSize, toFetch - rows.length));

  if (page.length === 0) {
    break;
  }

  rows = rows.concat(page);
  console.log(`Fetched ${rows.length.toLocaleString('en')} rows`);
}

const snapshot = buildSnapshot(rows, new Date(), wanted);

if (snapshot.incidents.id.length < wanted) {
  // Keep the snapshot in the repo rather than replace it with a short one.
  throw new Error(`Only ${snapshot.incidents.id.length} incidents, expected ${wanted}`);
}

await mkdir(new URL('.', output), { recursive: true });
await writeFile(output, JSON.stringify(snapshot));

console.log(
  `Saved ${snapshot.incidents.id.length.toLocaleString('en')} incidents, ` +
    `${snapshot.types.length} call types, ${snapshot.places.length.toLocaleString('en')} addresses`,
);
