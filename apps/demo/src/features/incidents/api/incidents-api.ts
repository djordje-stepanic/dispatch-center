import { categorize, type Incident, type IncidentDraft } from '../model/incident';
import { insertByTime, replaceById } from '../model/incident-list';
import { decodeSnapshot } from './snapshot';

interface IncidentList {
  /** Newest first. */
  incidents: readonly Incident[];
  timeZone: string;
}

// Shaped like a REST client (GET /incidents, POST /incidents, PUT /incidents/:id),
// so a real one can replace the mock without changes in the store.
export interface IncidentsApi {
  list(): Promise<IncidentList>;
  create(draft: IncidentDraft): Promise<Incident>;
  update(id: string, draft: IncidentDraft): Promise<Incident>;
}

export class ApiError extends Error {
  override name = 'ApiError';
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface MockOptions {
  snapshotUrl: string;
  /** Network delay in ms, so loading states show up like they would in production. */
  latency?: number;
}

// A fake server that keeps the snapshot in memory. It only lives for one page load.
export function createMockIncidentsApi({ snapshotUrl, latency = 400 }: MockOptions): IncidentsApi {
  let server: Promise<IncidentList> | undefined;
  // Ids for new incidents. A counter, because crypto.randomUUID() needs HTTPS or localhost.
  let created = 0;

  async function loadSnapshot(): Promise<IncidentList> {
    const response = await fetch(snapshotUrl);
    if (!response.ok) {
      throw new ApiError(`Could not load incidents (HTTP ${response.status})`);
    }
    return decodeSnapshot(await response.json());
  }

  function data() {
    // Retry after a failed download instead of keeping the failed promise.
    server ??= loadSnapshot().catch((error: unknown) => {
      server = undefined;
      throw error;
    });
    return server;
  }

  function toIncident(id: string, draft: IncidentDraft): Incident {
    return { ...draft, id, category: categorize(draft.title), location: null };
  }

  return {
    async list() {
      const [{ incidents, timeZone }] = await Promise.all([data(), wait(latency)]);
      return { incidents, timeZone };
    },

    async create(draft) {
      const [current] = await Promise.all([data(), wait(latency)]);
      created += 1;
      const incident = toIncident(`NEW-${String(created)}`, draft);
      current.incidents = insertByTime(current.incidents, incident);
      return incident;
    },

    async update(id, draft) {
      const [current] = await Promise.all([data(), wait(latency)]);
      if (!current.incidents.some((item) => item.id === id)) {
        throw new ApiError(`Incident ${id} not found`);
      }
      const incident = toIncident(id, draft);
      current.incidents = replaceById(current.incidents, incident);
      return incident;
    },
  };
}
