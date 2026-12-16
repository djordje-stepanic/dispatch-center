import type { Locale } from '../i18n';

// One file per customer. A new brand needs no component changes.
export interface Brand {
  id: string;
  name: string;
  tagline: Record<Locale, string>;
  /** Overrides for the library's CSS variables. Colors are [light theme, dark theme]. */
  tokens: Record<`--dc-${string}`, string | [light: string, dark: string]>;
}

// Safari before 17.5 has no light-dark(). Lightning CSS rewrites it in our CSS into two
// variables that the color scheme turns on and off. Brand values are set at runtime, so they
// use the same two variables.
const browserSupportsLightDark = CSS.supports('color', 'light-dark(#000, #fff)');

export function applyBrand(
  brand: Brand,
  root: HTMLElement = document.documentElement,
  supportsLightDark = browserSupportsLightDark,
) {
  // A brand lists only what it changes, so the previous brand's values go first.
  for (const name of Array.from(root.style)) {
    if (name.startsWith('--dc-')) {
      root.style.removeProperty(name);
    }
  }

  for (const [name, value] of Object.entries(brand.tokens)) {
    if (typeof value === 'string') {
      root.style.setProperty(name, value);
    } else {
      const [light, dark] = value;

      root.style.setProperty(
        name,
        supportsLightDark
          ? `light-dark(${light}, ${dark})`
          : `var(--lightningcss-light, ${light}) var(--lightningcss-dark, ${dark})`,
      );
    }
  }

  root.dataset.brand = brand.id;
  document.title = brand.name;
}
