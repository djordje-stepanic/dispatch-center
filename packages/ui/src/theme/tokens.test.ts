import { describe, expect, it } from 'vitest';
import tokensCss from './tokens.css?raw';

type Pair = { light: string; dark: string };

function readColorTokens(css: string) {
  const tokens = new Map<string, Pair>();

  for (const match of css.matchAll(
    /--dc-([\w-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi,
  )) {
    const [, name, light, dark] = match;

    if (name && light && dark) {
      tokens.set(name, { light, dark });
    }
  }

  return tokens;
}

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = (hex.slice(1).match(/../g) ?? []).map((part) => {
    const value = parseInt(part, 16) / 255;

    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);

  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

const textPairs = [
  ['color-text', 'color-bg'],
  ['color-text', 'color-surface-muted'],
  ['color-text-muted', 'color-bg'],
  ['color-text-muted', 'color-surface'],
  ['color-text-muted', 'color-surface-muted'],
  ['color-on-accent', 'color-accent'],
  ['color-accent', 'color-surface'],
  ['color-accent', 'color-accent-soft'],
  ['color-danger', 'color-danger-soft'],
  ['color-warning', 'color-warning-soft'],
  ['color-success', 'color-success-soft'],
  ['color-info', 'color-info-soft'],
] as const;

describe('color tokens', () => {
  const tokens = readColorTokens(tokensCss);

  it.each(textPairs)('%s on %s passes WCAG AA (4.5:1) in both themes', (text, background) => {
    const fg = tokens.get(text);
    const bg = tokens.get(background);

    expect(fg && bg).toBeTruthy();
    if (!fg || !bg) return;

    expect(contrast(fg.light, bg.light)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(fg.dark, bg.dark)).toBeGreaterThanOrEqual(4.5);
  });
});
