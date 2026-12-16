import { makeAutoObservable, observableRef, runInAction } from 'mobx';
import { reportError } from '../../../common/errors';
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
  // Incidents added or edited here. They stay in the timeline even when they are older
  // than its newest events, so a saved incident always shows up in both views.
  private saved: ReadonlySet<string> = new Set();

  constructor(
    private readonly api: IncidentsApi,
    /** How many of the newest incidents the timeline shows. */
    readonly timelineSize = 10_000,
  ) {
    // observableRef: MobX tracks the array, not each of the 100k rows.
    // Making every row observable took about 0.5 s; the rows never change in place anyway.
    makeAutoObservable<this, 'api' | 'loadId' | 'saved'>(
      this,
      {
        incidents: observableRef,
        saved: observableRef,
        api: false,
        timelineSize: false,
        loadId: false,
      },
      { autoBind: true },
    );
  }

  /** The newest events, like a live log, and older ones saved here. Cached until the list changes. */
  get timeline() {
    const newest = this.incidents.slice(0, this.timelineSize);

    if (this.saved.size === 0) {
      return newest;
    }

    const older = this.incidents
      .slice(this.timelineSize)
      .filter((incident) => this.saved.has(incident.id));

    return older.length === 0 ? newest : [...newest, ...older];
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
      reportError(error, 'load incidents');
    }
  }

  // Add and update wait for the server and let errors reach the caller,
  // so the form can stay open and show what went wrong.
  async add(draft: IncidentDraft) {
    const incident = await this.api.create(draft);

    runInAction(() => {
      this.incidents = insertByTime(this.incidents, incident);
      this.saved = new Set(this.saved).add(incident.id);
    });

    return incident;
  }

  async update(id: string, draft: IncidentDraft) {
    const incident = await this.api.update(id, draft);

    runInAction(() => {
      this.incidents = replaceById(this.incidents, incident);
      this.saved = new Set(this.saved).add(incident.id);
    });

    return incident;
  }
}
