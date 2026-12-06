import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { GroupedVirtuoso, type GroupedVirtuosoHandle } from 'react-virtuoso';
import { Button } from '../button/button';
import { dayKeyIn, groupByDay, previousDay } from './group-by-day';
import { groupOf, groupStarts, nextIndex } from './keyboard';
import styles from './timeline.module.css';

type TimelineStatus = 'loading' | 'error' | 'ready';

// Texts come from the app, so the library has no language of its own.
export interface TimelineLabels {
  today: string;
  yesterday: string;
  /** Size of a day, e.g. "128 events". */
  count: (count: number) => string;
  /** Read to screen readers when focus moves, e.g. "3 of 128". */
  position: (position: number, count: number) => string;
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
  /** Click, Enter or Space on an event, for example to open it for editing. */
  onSelect: (item: T) => void;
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
  onSelect,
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
  const listRef = useRef<GroupedVirtuosoHandle>(null);
  const scrollerRef = useRef<HTMLElement | null>(null);
  // Roving focus: one event is the active one, Tab comes back to it.
  // Kept by key, so it stays on the same event when new ones come in at the top.
  const [activeKey, setActiveKey] = useState<string>();
  const [focusInside, setFocusInside] = useState(false);
  // The list is virtualized, so an event far away is scrolled to first and focused once it renders.
  const focusOnRender = useRef<number | null>(null);
  // How often the list has scrolled to that event again, so it can never go back and forth.
  const scrollsToTarget = useRef(0);

  // A jump far away scrolls by estimated heights. Once the real ones are measured the list can
  // move, remove the focused event, and the focus falls to the page. Then the focus goes back
  // to the event the keys asked for, scrolling to it again if it is no longer drawn (a few
  // times at most).
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (view !== 'items' || !scroller) {
      return;
    }
    const observer = new MutationObserver(() => {
      const index = focusOnRender.current;
      const lost = document.activeElement === null || document.activeElement === document.body;
      if (index === null || !lost) {
        return;
      }
      const element = scroller.querySelector<HTMLElement>(
        `[data-timeline-index="${String(index)}"]`,
      );
      if (!element) {
        if (scrollsToTarget.current < 3) {
          scrollsToTarget.current += 1;
          listRef.current?.scrollToIndex({ index, align: 'start' });
        }
      } else {
        element.focus({ preventScroll: true });
      }
    });
    observer.observe(scroller, { childList: true, subtree: true });
    // A click, the mouse wheel or a touch means the user has moved on. The list must not
    // scroll back to the event while they scroll away from it.
    const forget = () => {
      focusOnRender.current = null;
    };
    const events = ['pointerdown', 'wheel', 'touchstart'] as const;
    for (const type of events) {
      document.addEventListener(type, forget, { capture: true, passive: true });
    }
    return () => {
      observer.disconnect();
      for (const type of events) {
        document.removeEventListener(type, forget, { capture: true });
      }
    };
  }, [view]);
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => getKey(item) === activeKey),
  );
  const starts = groupStarts(groups.map((group) => group.count));
  // What a screen reader hears after the event itself.
  const liveRef = useRef<HTMLDivElement>(null);
  const announced = useRef<{ group: number; index: number } | null>(null);

  // The day only when focus comes into it, then just the position, so moving inside a day is quick.
  function announce(index: number) {
    const group = groupOf(index, starts);
    const day = groups[group];
    // The same event can get focus twice in a row (the list hands it over); say it once.
    if (day === undefined || announced.current?.index === index) {
      return;
    }
    const position = labels.position(index - (starts[group] ?? 0) + 1, day.count);
    const text =
      group === announced.current?.group
        ? position
        : `${dayLabel(day.day)}, ${labels.count(day.count)}, ${position}`;
    announced.current = { group, index };
    // Straight into the DOM, not state: a render here would redraw the list while it is still
    // scrolling to the event, and the event could lose focus. A new node is read even if the
    // text is the same as before.
    const node = document.createElement('span');
    node.textContent = text;
    liveRef.current?.replaceChildren(node);
  }

  function focusItem(index: number) {
    const item = items[index];
    if (item === undefined) {
      return;
    }
    setActiveKey(getKey(item));
    const element = scrollerRef.current?.querySelector<HTMLElement>(
      `[data-timeline-index="${String(index)}"]`,
    );
    if (element) {
      // The browser scrolls it into view, below the sticky day (scroll-padding in the CSS).
      element.focus();
      return;
    }
    focusOnRender.current = index;
    scrollsToTarget.current = 0;
    // At the top, so a jump to another day shows that day's heading.
    listRef.current?.scrollToIndex({ index, align: 'start' });
  }

  function handleKeyDown(event: KeyboardEvent, index: number, item: T) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(item);
      return;
    }
    const target = nextIndex(event.key, index, starts, items.length);
    if (target === undefined) {
      return;
    }
    // The keys move the focus, not the scroll position.
    event.preventDefault();
    focusItem(target);
  }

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
        onFocus={() => {
          setFocusInside(true);
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setFocusInside(false);
            announced.current = null;
            // Only when the focus went somewhere else. Without a new target it can be the list
            // removing the event for a moment, and the event takes the focus back.
            if (event.relatedTarget) {
              focusOnRender.current = null;
            }
          }
        }}
      >
        {/* Always in the page: screen readers only read live regions that were there before. */}
        <div
          ref={liveRef}
          className={styles.visuallyHidden}
          aria-live="polite"
          aria-atomic="true"
        />
        {view === 'items' && (
          <GroupedVirtuoso
            ref={listRef}
            scrollerRef={(element) => {
              // Virtuoso can also scroll the window; this list always has its own scroller.
              scrollerRef.current = element instanceof HTMLElement ? element : null;
            }}
            className={styles.scroller}
            // The list is one Tab stop. Tab lands on the list and focus goes on to the active
            // event; while an event has focus, the next Tab leaves the timeline.
            tabIndex={focusInside ? -1 : 0}
            onFocus={(event) => {
              if (event.target === event.currentTarget) {
                focusItem(activeIndex);
              }
            }}
            // A few events above and below the screen are rendered, so the arrows find them.
            increaseViewportBy={240}
            // A first guess, one and a half rows like the placeholders; the real heights are
            // measured. Without it the list renders one event just to measure it, and End right
            // after loading would have no height to scroll to yet.
            defaultItemHeight={66}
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
              if (item === undefined) {
                return null;
              }
              return (
                <div
                  ref={(element) => {
                    // Focus as soon as the event is drawn. The target is kept until the focus
                    // moves on, so a new copy of the event takes the focus too.
                    if (element && focusOnRender.current === index) {
                      element.focus();
                    }
                  }}
                  className={styles.item}
                  role="button"
                  tabIndex={-1}
                  data-timeline-index={index}
                  onFocus={() => {
                    if (focusOnRender.current !== index) {
                      focusOnRender.current = null;
                    }
                    setActiveKey(getKey(item));
                    announce(index);
                  }}
                  onClick={() => {
                    onSelect(item);
                  }}
                  onKeyDown={(event) => {
                    handleKeyDown(event, index, item);
                  }}
                >
                  {renderItem(item)}
                </div>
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
