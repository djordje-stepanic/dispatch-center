import { afterEach, describe, expect, it, vi } from 'vitest';
import { readSetting, saveSetting } from './setting';

describe('settings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('keeps a value between visits', () => {
    saveSetting('dc-test', 'on');
    expect(readSetting('dc-test')).toBe('on');
  });

  it('keeps working when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => {
      saveSetting('dc-test', 'on');
    }).not.toThrow();
    expect(readSetting('dc-test')).toBeNull();
  });
});
