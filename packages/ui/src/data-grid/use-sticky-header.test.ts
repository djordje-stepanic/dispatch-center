import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStickyHeader } from './use-sticky-header';

let report: (top: number, ratio: number) => void;
let options: IntersectionObserverInit | undefined;
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback, init?: IntersectionObserverInit) {
    options = init;

    report = (top, ratio) => {
      const entry = { intersectionRatio: ratio, boundingClientRect: { top } };

      callback([entry as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    };
  }
  observe() {}
  disconnect = disconnect;
}

function setup() {
  const thead = document.createElement('thead');
  const sticky = document.createElement('div');

  // The height of the app's top bar.
  sticky.style.top = '48px';
  document.body.append(sticky);

  return renderHook(() => useStickyHeader({ current: thead }, { current: sticky }));
}

describe('useStickyHeader', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    disconnect.mockClear();
    document.body.replaceChildren();
  });

  it('watches the header below the top bar', () => {
    setup();

    expect(options?.rootMargin).toBe('-48px 0px 0px 0px');
  });

  it('is true only while the header is under the top bar', () => {
    const { result } = setup();

    expect(result.current).toBe(false);

    act(() => {
      report(20, 0.5);
    });
    expect(result.current).toBe(true);

    act(() => {
      report(48, 1);
    });
    expect(result.current).toBe(false);
  });

  it('stays false when the header leaves at the bottom of the screen', () => {
    const { result } = setup();

    act(() => {
      report(700, 0.5);
    });

    expect(result.current).toBe(false);
  });

  it('stops watching when the grid goes away', () => {
    const { unmount } = setup();

    unmount();

    expect(disconnect).toHaveBeenCalledOnce();
  });
});
