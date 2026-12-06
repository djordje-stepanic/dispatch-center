import { readSetting, saveSetting } from '../storage';
import type { Brand } from './brand';
import { defaultBrand } from './default/brand';
import { northgateBrand } from './northgate/brand';

export type { Brand } from './brand';
export { applyBrand } from './brand';

export const brands: readonly Brand[] = [defaultBrand, northgateBrand];

export function findBrand(id: string): Brand {
  return brands.find((brand) => brand.id === id) ?? defaultBrand;
}

const storageKey = 'dc-brand';

// A real deployment sets the brand in its config. The demo also lets you switch it, and
// that choice wins.
export function savedBrandId() {
  return readSetting(storageKey);
}

export function saveBrandId(id: string) {
  saveSetting(storageKey, id);
}
