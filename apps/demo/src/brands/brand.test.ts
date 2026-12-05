import { describe, expect, it } from 'vitest';
import { findBrand } from '.';
import { applyBrand } from './brand';
import { northgateBrand } from './northgate/brand';

describe('brands', () => {
  it('falls back to the default brand for an unknown id', () => {
    expect(findBrand('unknown').id).toBe('default');
    expect(findBrand('northgate').id).toBe('northgate');
  });

  it('applies brand tokens, id and page title', () => {
    const root = document.createElement('div');

    applyBrand(northgateBrand, root);

    expect(root.style.getPropertyValue('--dc-radius-md')).toBe('0.25rem');
    expect(root.style.getPropertyValue('--dc-color-accent')).not.toBe('');
    expect(root.dataset.brand).toBe('northgate');
    expect(document.title).toBe('Northgate Fire & Rescue');
  });
});
