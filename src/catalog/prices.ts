export const catalogPrices = new Map<string, number>([
  ["mug", 1200],
  ["pen", 350],
]);

export function catalogPrice(sku: string): number | undefined {
  return catalogPrices.get(sku);
}
