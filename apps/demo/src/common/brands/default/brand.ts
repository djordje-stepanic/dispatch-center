import type { Brand } from '../brand';

export const defaultBrand: Brand = {
  id: 'default',
  name: 'Dispatch Center',
  tagline: {
    en: 'Fire & EMS incidents · Seattle',
    'sr-Latn': 'Vatrogasci i hitna pomoć · Sijetl',
  },
  // Slate and cyan. The cyan is light enough to stay the same in both themes, with dark text
  // on it. Text and focus rings use a deeper blue in the light theme to keep their contrast.
  tokens: {
    '--dc-color-accent': ['#00aeef', '#3dc1f3'],
    '--dc-color-accent-hover': ['#33c0f2', '#82cfff'],
    '--dc-color-accent-soft': ['#e0f4fc', '#00344b'],
    '--dc-color-on-accent': ['#181e25', '#181e25'],
    '--dc-color-accent-text': ['#005197', '#3dc1f3'],
    '--dc-color-bg': ['#f0f0f0', '#181e25'],
    '--dc-color-surface': ['#ffffff', '#22282f'],
    '--dc-color-surface-muted': ['#f5f5f5', '#2c3239'],
    '--dc-color-surface-hover': ['#e8e8e8', '#363c43'],
    '--dc-color-border': ['#e0e0e0', '#363c43'],
    '--dc-color-border-strong': ['#8d9297', '#586472'],
    '--dc-color-text': ['#181e25', '#edf0f4'],
    '--dc-color-text-muted': ['#464b51', '#c2c8cf'],
  },
};
