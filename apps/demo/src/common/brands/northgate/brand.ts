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
    // Material's typeface; titles in Medium, not Semibold.
    '--dc-font-sans': "Roboto, system-ui, -apple-system, 'Segoe UI', sans-serif",
    '--dc-font-weight-bold': '500',
    '--dc-letter-spacing-tight': '0',
    // Tonal colors from a red seed: the surfaces carry a hint of the brand color.
    '--dc-color-accent': ['#b3261e', '#ffb4ab'],
    '--dc-color-accent-hover': ['#8c1d18', '#ffdad6'],
    '--dc-color-accent-soft': ['#f9dedc', '#73332e'],
    '--dc-color-on-accent': ['#ffffff', '#690005'],
    '--dc-color-bg': ['#fff8f7', '#1a1110'],
    '--dc-color-surface': ['#ffffff', '#231918'],
    '--dc-color-surface-muted': ['#fceae7', '#322827'],
    '--dc-color-surface-hover': ['#f1dedc', '#3d3231'],
    '--dc-color-border': ['#ecdcd9', '#3d3231'],
    '--dc-color-border-strong': ['#a8908c', '#a08c89'],
    '--dc-color-text': ['#231918', '#f1dfdc'],
    '--dc-color-text-muted': ['#534341', '#d8c2be'],
    // Material's shapes: pill buttons and tabs, small corners on fields, and cards with a
    // level 1 shadow instead of an outline. Plain buttons are flat.
    '--dc-radius-sm': '0.5rem',
    '--dc-radius-md': '0.75rem',
    '--dc-radius-lg': '1rem',
    '--dc-button-radius': 'var(--dc-radius-full)',
    '--dc-control-radius': '0.5rem',
    '--dc-card-border-color': 'transparent',
    '--dc-card-shadow': '0 1px 2px rgb(0 0 0 / 0.3), 0 1px 3px 1px rgb(0 0 0 / 0.15)',
    '--dc-shadow-sm': 'none',
  },
};
