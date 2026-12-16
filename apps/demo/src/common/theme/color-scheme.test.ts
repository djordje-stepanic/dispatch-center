import { afterEach, describe, expect, it } from 'vitest';
import { applyColorScheme, readColorScheme, saveColorScheme } from './color-scheme';

describe('color scheme', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('is light by default', () => {
    expect(readColorScheme()).toBe('light');
  });

  it('remembers the user choice', () => {
    saveColorScheme('dark');
    expect(readColorScheme()).toBe('dark');
  });

  it('ignores unknown stored values', () => {
    localStorage.setItem('dc-color-scheme', 'purple');
    expect(readColorScheme()).toBe('light');
  });

  it('sets the attribute the tokens listen to', () => {
    const root = document.createElement('div');

    applyColorScheme('dark', root);
    expect(root.dataset.colorScheme).toBe('dark');
  });
});
