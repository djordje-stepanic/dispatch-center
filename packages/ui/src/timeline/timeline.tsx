import { useEffect, useState, type ReactNode } from 'react';
import { GroupedVirtuoso } from 'react-virtuoso';
import { Button } from '../button/button';
import { dayKeyIn, groupByDay, previousDay } from './group-by-day';
import styles from './timeline.module.css';

type TimelineStatus = 'loading' | 'error' | 'ready';

// Texts come from the app, so the library has no language of its own.
export interface TimelineLabels {
  today: string;
  yesterday: string;
  /** Size of a day, e.g. "128 events". */
  count: (count: number) => string;
  /** Shown and announced while the events load. */
  loading: string;
  loadError: string;
  retry: string;
  empty: string;
}

export interface TimelineProps<T> {
  /** Sorted by time, newest first like a log or oldest first. Each day becomes a group. */
  items: readonly T[];
  getKey: (item: T) => string;
  /** Unix time in milliseconds. */
  getTime: (item: T) => number;
  renderItem: (item: T) => ReactNode;
  /** Accessible name of the list. */
  label: string;
  labels: TimelineLabels;
  /** Shown above the list, for example a title. */
  header?: ReactNode;
  locale?: string;
  /** Days start at midnight in this zone. Defaults to the viewer's zone. */
  timeZone?: string;
  /** The data comes from the app, so the app says when it is loading or failed. */
  status?: TimelineStatus;
  onRetry?: (() => void) | undefined;
  className?: string | undefined;
}

const skeletonWidths = ['70%', '52%', '84%', '61%', '76%', '58%'];

// A console stays open overnight, so "Today" has to move on at midnight.
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60_000);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
}

export function Timeline<T>({
  items,
  getKey,
  getTime,
  renderItem,
  label,
  labels,
  header,
  locale = 'en',
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  status = 'ready',
  onRetry,
  className,
}: TimelineProps<T>) {
  const now = useNow();
  // 10,000 events make about 30 groups. Only the visible ones are rendered.
  const groups = groupByDay(items, getTime, timeZone);
  const today = dayKeyIn(timeZone)(now);
  const yesterday = previousDay(today);
  // The day key is a calendar date, so it is formatted as UTC to stay on the same day.
  const thisYear = today.slice(0, 4);
  const dateFormat = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const dateWithYearFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
    timeZone: 'UTC',
  });
  const view = status === 'ready' ? (items.length > 0 ? 'items' : 'empty') : status;

  function dayLabel(day: string) {
    if (day === today) {
      return labels.today;
    }
    if (day === yesterday) {
      return labels.yesterday;
    }
    const date = new Date(`${day}T12:00:00Z`);
    return (day.startsWith(thisYear) ? dateFormat : dateWithYearFormat).format(date);
  }

  return (
    <div className={[styles.timeline, className].filter(Boolean).join(' ')}>
      {header && <div className={styles.header}>{header}</div>}
      <div
        className={styles.body}
        role="region"
        aria-label={label}
        aria-busy={status === 'loading' || undefined}
        data-view={view}
      >
        {view === 'items' && (
          <GroupedVirtuoso
            className={styles.scroller}
            groupCounts={groups.map((group) => group.count)}
            // Rendered in a sticky header, so the day stays in view while its events scroll.
            groupContent={(groupIndex) => {
              const group = groups[groupIndex];
              return (
                group && (
                  <h3 className={styles.day}>
                    <span>{dayLabel(group.day)}</span>{' '}
                    <span className={styles.count}>{labels.count(group.count)}</span>
                  </h3>
                )
              );
            }}
            itemContent={(index) => {
              const item = items[index];
              return item === undefined ? null : (
                <div className={styles.item}>{renderItem(item)}</div>
              );
            }}
            computeItemKey={(index) => {
              const item = items[index];
              return item === undefined ? index : getKey(item);
            }}
          />
        )}
        {view === 'loading' && (
          <div className={styles.placeholder}>
            <p className={styles.visuallyHidden}>{labels.loading}</p>
            {skeletonWidths.map((width, index) => (
              <div key={index} className={styles.skeletonItem} aria-hidden="true">
                <span className={styles.skeleton} style={{ width: '3rem' }} />
                <span className={styles.skeleton} style={{ width }} />
              </div>
            ))}
          </div>
        )}
        {view === 'error' && (
          <div className={styles.message}>
            <p role="alert">{labels.loadError}</p>
            {onRetry && <Button onClick={onRetry}>{labels.retry}</Button>}
          </div>
        )}
        {view === 'empty' && (
          <div className={styles.message}>
            <p>{labels.empty}</p>
          </div>
        )}
      </div>
    </div>
  );
}
