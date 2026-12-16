import { useEffect, type RefObject } from 'react';
import type { GroupedVirtuosoHandle } from 'react-virtuoso';

interface FocusRecoveryRefs {
  scrollerRef: RefObject<HTMLElement | null>;
  listRef: RefObject<GroupedVirtuosoHandle | null>;
  /** Index of the event to focus once it is drawn, or null. */
  focusOnRender: RefObject<number | null>;
  /** How often the list has scrolled to that event again, so it can never go back and forth. */
  scrollsToTarget: RefObject<number>;
}

/** Keeps keyboard focus on the event the keys asked for, while the virtual list measures and redraws. */
export function useFocusRecovery(
  active: boolean,
  { scrollerRef, listRef, focusOnRender, scrollsToTarget }: FocusRecoveryRefs,
) {
  // A jump far away scrolls by estimated heights. Once the real ones are measured the list can
  // move, remove the focused event, and the focus falls to the page. Then the focus goes back
  // to the event the keys asked for, scrolling to it again if it is no longer drawn (a few
  // times at most).
  useEffect(() => {
    const scroller = scrollerRef.current;

    if (!active || !scroller) {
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
  }, [active, scrollerRef, listRef, focusOnRender, scrollsToTarget]);
}
