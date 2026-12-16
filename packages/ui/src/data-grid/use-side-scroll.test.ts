import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSideScroll } from './use-side-scroll';

let resize: () => void;
const observed: Element[] = [];
const disconnect = vi.fn();

class FakeResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    resize = () => {
      callback([], this as unknown as ResizeObserver);
    };
  }
  observe(element: Element) {
    observed.push(element);
  }
  disconnect = disconnect;
}

function region(scrollLeft: number, scrollWidth: number, clientWidth: number) {
  const element = document.createElement('div');

  Object.defineProperties(element, {
    scrollLeft: { value: scrollLeft, writable: true },
    scrollWidth: { value: scrollWidth },
    clientWidth: { value: clientWidth },
  });

  return element;
}

function setup(scroll: HTMLDivElement) {
  const table = document.createElement('table');

  return { table, ...renderHook(() => useSideScroll({ current: scroll }, { current: table })) };
}

describe('useSideScroll', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    observed.length = 0;
    disconnect.mockClear();
  });

  it('shows there is more at the end when the table is wider than the screen', () => {
    const { result } = setup(region(0, 1000, 400));

    act(() => {
      resize();
    });

    expect(result.current.scrolledFromStart).toBe(false);
    expect(result.current.moreAtEnd).toBe(true);
  });

  it('shows nothing when the whole table fits', () => {
    const { result } = setup(region(0, 400, 400));

    act(() => {
      resize();
    });

    expect(result.current.scrolledFromStart).toBe(false);
    expect(result.current.moreAtEnd).toBe(false);
  });

  it('follows the scroll position through update', () => {
    const scroll = region(0, 1000, 400);
    const { result } = setup(scroll);

    scroll.scrollLeft = 300;
    act(() => {
      result.current.update(scroll);
    });
    expect(result.current.scrolledFromStart).toBe(true);
    expect(result.current.moreAtEnd).toBe(true);

    scroll.scrollLeft = 600;
    act(() => {
      result.current.update(scroll);
    });
    expect(result.current.moreAtEnd).toBe(false);
  });

  it('reads a right-to-left page the same way, where scrollLeft is negative', () => {
    const scroll = region(-600, 1000, 400);
    const { result } = setup(scroll);

    act(() => {
      result.current.update(scroll);
    });

    expect(result.current.scrolledFromStart).toBe(true);
    expect(result.current.moreAtEnd).toBe(false);
  });

  it('watches both the scroll area and the table, and stops when the grid goes away', () => {
    const scroll = region(0, 1000, 400);
    const { table, unmount } = setup(scroll);

    expect(observed).toEqual([scroll, table]);

    unmount();

    expect(disconnect).toHaveBeenCalledOnce();
  });
});
