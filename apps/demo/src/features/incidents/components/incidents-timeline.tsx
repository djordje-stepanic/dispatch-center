import { Badge, Timeline } from '@dispatch-center/ui';
import { observer } from 'mobx-react-lite';
import { useTranslation } from 'react-i18next';
import { useLocale, useTimelineLabels } from '../../../common/i18n';
import type { Incident } from '../model/incident';
import type { IncidentsStore } from '../store/incidents-store';
import { categoryTone } from './category-tone';
import { useIncidentEditor } from './incident-editor';
import { PinIcon } from './icons';
import styles from './incidents-timeline.module.css';

export const IncidentsTimeline = observer(function IncidentsTimeline({
  store,
  className,
}: {
  store: IncidentsStore;
  className?: string | undefined;
}) {
  const { t } = useTranslation();
  const labels = useTimelineLabels();
  const locale = useLocale();
  const editor = useIncidentEditor();
  // The day is in the heading, so the event only needs the time.
  const timeFormat = new Intl.DateTimeFormat(locale, {
    timeStyle: 'short',
    timeZone: store.timeZone,
  });

  function renderIncident(incident: Incident) {
    return (
      <div className={styles.event} data-tone={categoryTone[incident.category]}>
        <time className={styles.time} dateTime={new Date(incident.time).toISOString()}>
          {timeFormat.format(incident.time)}
        </time>
        <div className={styles.details}>
          <p className={styles.title}>{incident.title}</p>
          {incident.address && (
            <p className={styles.address}>
              <PinIcon />
              <span>{incident.address}</span>
            </p>
          )}
        </div>
        <Badge tone={categoryTone[incident.category]}>
          {t(`incidents.categories.${incident.category}`)}
        </Badge>
      </div>
    );
  }

  return (
    <Timeline
      className={className}
      items={store.timeline}
      getKey={(incident) => incident.id}
      getTime={(incident) => incident.time}
      renderItem={renderIncident}
      // The same panel as the pencil in the table.
      onSelect={editor.edit}
      label={t('incidents.timeline.title')}
      labels={labels}
      locale={locale}
      timeZone={store.timeZone}
      status={store.status === 'idle' ? 'loading' : store.status}
      onRetry={() => void store.load()}
      header={
        <>
          <h2 className={styles.heading}>{t('incidents.timeline.title')}</h2>
          {store.status === 'ready' && (
            <p className={styles.description}>
              {t('incidents.timeline.description', {
                count: Math.min(store.incidents.length, store.timelineSize),
              })}
            </p>
          )}
        </>
      }
    />
  );
});
