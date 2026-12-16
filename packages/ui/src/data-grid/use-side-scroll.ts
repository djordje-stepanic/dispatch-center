import { useEffect, useState, type RefObject } from 'react';

/** Is the table scrolled away from its start, and is there more of it at the end? */
function sideways(region: HTMLElement) {
  const left = Math.abs(region.scrollLeft);

  return { fromStart: left > 0, moreAtEnd: left < region.scrollWidth - region.clientWidth - 1 };
}

/** For the shadows that show the table goes on to the side. Call update on scroll. */
export function useSideScroll(
  scrollRef: RefObject<HTMLDivElement | null>,
  tableRef: RefObject<HTMLTableElement | null>,
) {
  const [scrolledFromStart, setScrolledFromStart] = useState(false);
  const [moreAtEnd, setMoreAtEnd] = useState(false);

  function update(region: HTMLElement) {
    const edges = sideways(region);

    setScrolledFromStart(edges.fromStart);
    setMoreAtEnd(edges.moreAtEnd);
  }

  // The table width changes with the screen and with hidden columns, not only on scroll.
  useEffect(() => {
    const region = scrollRef.current;
    const table = tableRef.current;

    if (!region || !table) {
      return;
    }

    const observer = new ResizeObserver(() => {
      const edges = sideways(region);

      setScrolledFromStart(edges.fromStart);
      setMoreAtEnd(edges.moreAtEnd);
    });

    observer.observe(region);
    observer.observe(table);

    return () => {
      observer.disconnect();
    };
  }, [scrollRef, tableRef]);

  return { scrolledFromStart, moreAtEnd, update };
}
