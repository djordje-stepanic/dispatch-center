import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import type { IncidentsApi } from '../api/incidents-api';
import type { Incident, IncidentDraft } from '../model/incident';
import { insertByTime, replaceById } from '../model/incident-list';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export class IncidentsStore {
  status: LoadStatus = 'idle';
  /** Newest first. */
  incidents: readonly Incident[] = [];
  /** Time zone of the dispatch center. Times are shown in it, not in the viewer's zone. */
  timeZone = 'UTC';

  // Ignores an older load that finishes after a newer one.
  private loadId = 0;

  constructor(
    private readonly api: IncidentsApi,
    private readonly timelineSize = 10_000,
  ) {
    // observableRef: MobX tracks the array, not each of the 100k rows.
    // Making every row observable took about 0.5 s; the rows never change in place anyway.
    makeAutoObservable<this, 'api' | 'timelineSize' | 'loadId'>(
      this,
      { incidents: observableRef, api: false, timelineSize: false, loadId: false },
      { autoBind: true },
    );
  }

  /** The newest events, like a live log. Cached until the list changes. */
  get timeline() {
    return this.incidents.slice(0, this.timelineSize);
  }

  async load() {
    const id = ++this.loadId;
    this.status = 'loading';
    try {
      const { incidents, timeZone } = await this.api.list();
      if (id !== this.loadId) {
        return;
      }
      runInAction(() => {
        this.incidents = incidents;
        this.timeZone = timeZone;
        this.status = 'ready';
      });
    } catch (error) {
      if (id !== this.loadId) {
        return;
      }
      runInAction(() => {
        this.status = 'error';
      });
      console.error(error);
    }
  }

  // Add and update wait for the server and let errors reach the caller,
  // so the form can stay open and show what went wrong.
  async add(draft: IncidentDraft) {
    const incident = await this.api.create(draft);
    runInAction(() => {
      this.incidents = insertByTime(this.incidents, incident);
    });
    return incident;
  }

  async update(id: string, draft: IncidentDraft) {
    const incident = await this.api.update(id, draft);
    runInAction(() => {
      this.incidents = replaceById(this.incidents, incident);
    });
    return incident;
  }
}
