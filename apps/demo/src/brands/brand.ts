import type { Locale } from '../common/i18n';

// One file per customer. A new brand needs no component changes.
export interface Brand {
  id: string;
  name: string;
  tagline: Record<Locale, string>;
  /** Overrides for the library's CSS variables. */
  tokens: Record<`--dc-${string}`, string>;
}

export function applyBrand(brand: Brand, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(brand.tokens)) {
    root.style.setProperty(name, value);
  }
  root.dataset.brand = brand.id;
  document.title = brand.name;
}
