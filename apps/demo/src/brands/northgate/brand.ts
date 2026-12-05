import type { Brand } from '../brand';

// A fictional customer, to show that a brand is configuration only.
export const northgateBrand: Brand = {
  id: 'northgate',
  name: 'Northgate Fire & Rescue',
  tagline: {
    en: 'Incident dashboard',
    'sr-Latn': 'Pregled incidenata',
  },
  tokens: {
    '--dc-color-accent': 'light-dark(#b42318, #ff8a7a)',
    '--dc-color-accent-hover': 'light-dark(#912018, #ffa89b)',
    '--dc-color-on-accent': 'light-dark(#ffffff, #1f0a08)',
    '--dc-radius-md': '0.25rem',
    '--dc-radius-lg': '0.375rem',
  },
};
