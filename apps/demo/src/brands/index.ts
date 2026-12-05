import type { Brand } from './brand';
import { defaultBrand } from './default/brand';
import { northgateBrand } from './northgate/brand';

export type { Brand } from './brand';
export { applyBrand } from './brand';

export const brands: readonly Brand[] = [defaultBrand, northgateBrand];

export function findBrand(id: string): Brand {
  return brands.find((brand) => brand.id === id) ?? defaultBrand;
}
