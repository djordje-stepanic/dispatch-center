import { readSetting, saveSetting } from '../storage';

type ColorScheme = 'light' | 'dark';

const storageKey = 'dc-color-scheme';

// Light by default; the user's choice is remembered.
export function readColorScheme(): ColorScheme {
  return readSetting(storageKey) === 'dark' ? 'dark' : 'light';
}

export function applyColorScheme(
  scheme: ColorScheme,
  root: HTMLElement = document.documentElement,
) {
  root.dataset.colorScheme = scheme;
}

export function saveColorScheme(scheme: ColorScheme) {
  saveSetting(storageKey, scheme);
}
