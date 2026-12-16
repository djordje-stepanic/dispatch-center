/** First index of each group, from the group sizes. */
export function groupStarts(counts: readonly number[]) {
  const starts: number[] = [];
  let start = 0;

  for (const count of counts) {
    starts.push(start);
    start += count;
  }

  return starts;
}

/** Which group an index is in. */
export function groupOf(index: number, starts: readonly number[]) {
  return starts.findLastIndex((start) => start <= index);
}

/**
 * Where a key moves the focus: up and down go event by event, left and right go day by day
 * to the first event of the day. Undefined for keys the timeline doesn't handle.
 */
export function nextIndex(
  key: string,
  index: number,
  starts: readonly number[],
  total: number,
): number | undefined {
  const group = groupOf(index, starts);

  switch (key) {
    case 'ArrowDown':
      return Math.min(index + 1, total - 1);
    case 'ArrowUp':
      return Math.max(index - 1, 0);
    case 'ArrowRight':
      return starts[group + 1] ?? index;
    case 'ArrowLeft':
      return starts[group - 1] ?? index;
    case 'Home':
      return 0;
    case 'End':
      return total - 1;
    default:
      return undefined;
  }
}
