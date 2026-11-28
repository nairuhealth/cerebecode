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

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

function asCents(value: bigint, label: string): number {
  if (value < 0n || value > MAX_SAFE) {
    throw new RangeError(`${label} exceeds the supported range`);
  }
  return Number(value);
}

function roundedTax(subtotalCents: bigint, taxRateBasisPoints: bigint): bigint {
  const product = subtotalCents * taxRateBasisPoints;
  const denominator = 10_000n;
  const quotient = product / denominator;
  const remainder = product % denominator;
  if (remainder * 2n >= denominator) return quotient + 1n;
  return quotient;
}

export function taxOn(subtotalCents: number, taxRateBasisPoints: number): number {
  if (!Number.isSafeInteger(taxRateBasisPoints) || taxRateBasisPoints < 0) {
    throw new RangeError("taxRateBasisPoints must be a non-negative integer");
  }
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
    throw new RangeError("subtotalCents must be a non-negative integer");
  }
  return asCents(roundedTax(BigInt(subtotalCents), BigInt(taxRateBasisPoints)), "tax");
}

export function totals(items: LineItem[], taxRateBasisPoints: number): Totals {
  if (!Number.isSafeInteger(taxRateBasisPoints) || taxRateBasisPoints < 0) {
    throw new RangeError("taxRateBasisPoints must be a non-negative integer");
  }
  let subtotal = 0n;
  for (const item of items) {
    if (!Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new RangeError(`unitPriceCents must be a non-negative integer (${item.sku})`);
    }
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new RangeError(`quantity must be a positive integer (${item.sku})`);
    }
    const line = BigInt(item.unitPriceCents) * BigInt(item.quantity);
    if (line > MAX_SAFE) {
      throw new RangeError(`line total exceeds the supported range (${item.sku})`);
    }
    subtotal += line;
    if (subtotal > MAX_SAFE) {
      throw new RangeError("subtotal exceeds the supported range");
    }
  }
  const subtotalCents = asCents(subtotal, "subtotal");
  const taxCents = taxOn(subtotalCents, taxRateBasisPoints);
  const totalCents = asCents(subtotal + BigInt(taxCents), "total");
  return { subtotalCents, taxCents, totalCents };
}
