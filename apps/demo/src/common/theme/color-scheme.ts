export type ColorScheme = 'light' | 'dark';

const storageKey = 'dc-color-scheme';

// Light by default; the user's choice is remembered.
export function readColorScheme(): ColorScheme {
  try {
    return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyColorScheme(
  scheme: ColorScheme,
  root: HTMLElement = document.documentElement,
) {
  root.dataset.colorScheme = scheme;
}

export function saveColorScheme(scheme: ColorScheme) {
  try {
    localStorage.setItem(storageKey, scheme);
  } catch {
    // Storage can be blocked (e.g. private mode); the choice then lasts for this visit only.
  }
}
