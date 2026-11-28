export interface LineItem {
  sku: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Totals {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}

export function taxOn(subtotalCents: number, taxRateBasisPoints: number): number {
  if (!Number.isSafeInteger(taxRateBasisPoints) || taxRateBasisPoints < 0) {
    throw new RangeError("taxRateBasisPoints must be a non-negative integer");
  }
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
    throw new RangeError("subtotalCents must be a non-negative integer");
  }
  const product = subtotalCents * taxRateBasisPoints;
  if (!Number.isSafeInteger(product)) {
    throw new RangeError("tax exceeds the supported range");
  }
  return Math.round(product / 10_000);
}

export function totals(items: LineItem[], taxRateBasisPoints: number): Totals {
  if (!Number.isSafeInteger(taxRateBasisPoints) || taxRateBasisPoints < 0) {
    throw new RangeError("taxRateBasisPoints must be a non-negative integer");
  }
  let subtotalCents = 0;
  for (const item of items) {
    if (!Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new RangeError(`unitPriceCents must be a non-negative integer (${item.sku})`);
    }
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new RangeError(`quantity must be a positive integer (${item.sku})`);
    }
    const lineCents = item.unitPriceCents * item.quantity;
    if (!Number.isSafeInteger(lineCents)) {
      throw new RangeError(`line total exceeds the supported range (${item.sku})`);
    }
    subtotalCents += lineCents;
    if (!Number.isSafeInteger(subtotalCents)) {
      throw new RangeError("subtotal exceeds the supported range");
    }
  }
  const taxCents = taxOn(subtotalCents, taxRateBasisPoints);
  const totalCents = subtotalCents + taxCents;
  if (!Number.isSafeInteger(totalCents)) {
    throw new RangeError("total exceeds the supported range");
  }
  return { subtotalCents, taxCents, totalCents };
}
