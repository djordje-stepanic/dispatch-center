import { useEffect, useState, type RefObject } from 'react';

/** True once the real header scrolls under the app's top bar, so the header copy shows. */
export function useStickyHeader(
  theadRef: RefObject<HTMLTableSectionElement | null>,
  stickyRef: RefObject<HTMLDivElement | null>,
) {
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const thead = theadRef.current;
    const sticky = stickyRef.current;

    if (!thead || !sticky) {
      return;
    }

    const top = Number.parseFloat(getComputedStyle(sticky).top) || 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) {
          setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top < top);
        }
      },
      { rootMargin: `-${top}px 0px 0px 0px`, threshold: [0, 1] },
    );

    observer.observe(thead);

    return () => {
      observer.disconnect();
    };
  }, [theadRef, stickyRef]);

  return stuck;
}
