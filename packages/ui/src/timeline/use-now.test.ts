import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from './use-now';

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 1, 23, 59, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('moves on every minute, so the day changes after midnight', () => {
    const { result } = renderHook(() => useNow());

    expect(new Date(result.current).getDate()).toBe(1);

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(new Date(result.current).getDate()).toBe(2);
  });

  it('stops the timer when the component goes away', () => {
    const { unmount } = renderHook(() => useNow());

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
