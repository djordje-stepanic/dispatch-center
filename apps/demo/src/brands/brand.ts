import type { Locale } from '../common/i18n';

// One file per customer. A new brand needs no component changes.
export interface Brand {
  id: string;
  name: string;
  tagline: Record<Locale, string>;
  /** Overrides for the library's CSS variables. */
  tokens: Record<`--dc-${string}`, string>;
}

// Safari before 17.5 has no light-dark(). Build-time CSS is rewritten by Lightning CSS,
// but brand values are set at runtime, so there we keep the light value.
const supportsLightDark = CSS.supports('color', 'light-dark(#000, #fff)');

export function applyBrand(brand: Brand, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(brand.tokens)) {
    root.style.setProperty(
      name,
      supportsLightDark ? value : value.replace(/light-dark\(\s*([^,]+),[^)]*\)/g, '$1'),
    );
  }
  root.dataset.brand = brand.id;
  document.title = brand.name;
}
