import { describe, expect, it } from 'vitest';
import { groupStarts, nextIndex } from './keyboard';

// Three days: events 0–2, 3–4 and 5–8.
const starts = groupStarts([3, 2, 4]);
const move = (key: string, index: number) => nextIndex(key, index, starts, 9);

describe('groupStarts', () => {
  it('gives the first index of each group', () => {
    expect(starts).toEqual([0, 3, 5]);
    expect(groupStarts([])).toEqual([]);
  });
});

describe('nextIndex', () => {
  it('goes up and down event by event, also into the next day', () => {
    expect(move('ArrowDown', 2)).toBe(3);
    expect(move('ArrowUp', 3)).toBe(2);
  });

  it('stays at the ends of the list', () => {
    expect(move('ArrowUp', 0)).toBe(0);
    expect(move('ArrowDown', 8)).toBe(8);
  });

  it('goes left and right to the first event of the day before or after', () => {
    expect(move('ArrowRight', 1)).toBe(3);
    expect(move('ArrowRight', 4)).toBe(5);
    expect(move('ArrowLeft', 6)).toBe(3);
    expect(move('ArrowLeft', 3)).toBe(0);
  });

  it('stays in the first or last day when there is no day further', () => {
    expect(move('ArrowLeft', 1)).toBe(1);
    expect(move('ArrowRight', 6)).toBe(6);
  });

  it('jumps to the first and the last event', () => {
    expect(move('Home', 6)).toBe(0);
    expect(move('End', 1)).toBe(8);
  });

  it('leaves other keys alone', () => {
    expect(move('a', 1)).toBeUndefined();
  });
});
