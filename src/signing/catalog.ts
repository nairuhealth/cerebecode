const prices = new Map<string, number>([
  ["mug", 1200],
  ["pen", 350],
]);

export function catalogPrice(sku: string): number | undefined {
  return prices.get(sku);
}
