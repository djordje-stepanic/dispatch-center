import type { Brand } from '../brand';
import './fonts.css';

// A fictional customer in the style of Material Design 3, to show that a brand is
// configuration only: its own font, colors, shapes and depth, with no component changes.
export const northgateBrand: Brand = {
  id: 'northgate',
  name: 'Northgate Fire & Rescue',
  tagline: {
    en: 'Incident dashboard',
    'sr-Latn': 'Pregled incidenata',
  },
  tokens: {
    // The typeface of Material 3 Expressive, with Roboto (built into Android) as the fallback.
    // Material's type scale: labels in Medium, headlines in Regular.
    '--dc-font-sans':
      "'Google Sans Flex', Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif",
    '--dc-font-weight-bold': '500',
    '--dc-font-weight-heading': '400',
    '--dc-letter-spacing-tight': '0',
    // Tonal colors from a green seed: the surfaces carry a hint of the brand color.
    '--dc-color-accent': ['#006c4a', '#6edba9'],
    '--dc-color-accent-hover': ['#005237', '#8bf8c4'],
    '--dc-color-accent-soft': ['#8bf8c4', '#005237'],
    '--dc-color-on-accent': ['#ffffff', '#003824'],
    '--dc-color-bg': ['#f8faf6', '#111412'],
    '--dc-color-surface': ['#ffffff', '#1d201e'],
    '--dc-color-surface-muted': ['#eceeea', '#272b28'],
    '--dc-color-surface-hover': ['#e1e3df', '#323633'],
    '--dc-color-border': ['#dce5dd', '#323633'],
    '--dc-color-border-strong': ['#8a938c', '#8a938c'],
    '--dc-color-text': ['#191c1a', '#e1e3df'],
    '--dc-color-text-muted': ['#404943', '#c0c9c1'],
    // Material's shapes: pill buttons and tabs, chips with small corners, filled fields with
    // a bottom line, rounded sheets, and cards with a level 1 shadow instead of an outline.
    // Plain buttons are flat.
    '--dc-radius-sm': '0.5rem',
    '--dc-radius-md': '0.75rem',
    '--dc-radius-lg': '1rem',
    '--dc-button-radius': 'var(--dc-radius-full)',
    '--dc-control-radius': '0.25rem 0.25rem 0 0',
    '--dc-control-bg': ['#e1e3df', '#323633'],
    // Darker than the border, so the line keeps 3:1 against the field (WCAG 1.4.11).
    '--dc-control-line-color': 'var(--dc-color-text-muted)',
    '--dc-control-frame-color': 'transparent',
    '--dc-badge-radius': '0.5rem',
    '--dc-side-sheet-radius': '1rem 0 0 1rem',
    '--dc-bottom-sheet-radius': '1.75rem',
    '--dc-card-border-color': 'transparent',
    '--dc-card-shadow': '0 1px 2px rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15)',
    '--dc-shadow-sm': 'none',
    // Material's level 3 shadow for menus and side sheets.
    '--dc-shadow-lg': '0 1px 3px rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15)',
  },
};
