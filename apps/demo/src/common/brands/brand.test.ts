import { describe, expect, it } from 'vitest';
import { findBrand, saveBrandId, savedBrandId } from '.';
import { applyBrand } from './brand';
import { defaultBrand } from './default/brand';
import { northgateBrand } from './northgate/brand';

describe('brands', () => {
  it('falls back to the default brand for an unknown id', () => {
    expect(findBrand('unknown').id).toBe('default');
    expect(findBrand('northgate').id).toBe('northgate');
  });

  it('applies brand tokens, id and page title', () => {
    const root = document.createElement('div');

    applyBrand(northgateBrand, root);

    expect(root.style.getPropertyValue('--dc-radius-md')).toBe('0.75rem');
    expect(root.style.getPropertyValue('--dc-font-sans')).toMatch(/^'Google Sans Flex', Roboto, /);
    expect(root.dataset.brand).toBe('northgate');
    expect(document.title).toBe('Northgate Fire & Rescue');
  });

  it('removes the previous brand when switching to another', () => {
    const root = document.createElement('div');

    applyBrand(northgateBrand, root, true);
    applyBrand(defaultBrand, root, true);

    expect(root.style.getPropertyValue('--dc-color-accent')).toBe('light-dark(#00aeef, #3dc1f3)');
    expect(root.style.getPropertyValue('--dc-radius-md')).toBe('');
    expect(root.dataset.brand).toBe('default');
    expect(document.title).toBe('Dispatch Center');
  });

  it('remembers the brand picked in the demo', () => {
    expect(savedBrandId()).toBeNull();
    saveBrandId('northgate');
    expect(savedBrandId()).toBe('northgate');
    localStorage.clear();
  });

  it('sets both theme colors, with or without light-dark() in the browser', () => {
    const modern = document.createElement('div');
    const old = document.createElement('div');

    applyBrand(northgateBrand, modern, true);
    applyBrand(northgateBrand, old, false);

    expect(modern.style.getPropertyValue('--dc-color-accent')).toBe('light-dark(#006c4a, #6edba9)');
    expect(old.style.getPropertyValue('--dc-color-accent')).toBe(
      'var(--lightningcss-light, #006c4a) var(--lightningcss-dark, #6edba9)',
    );
  });
});
