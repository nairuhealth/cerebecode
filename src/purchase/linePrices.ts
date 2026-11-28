import type { Request, Response } from "express";
import { priceForSku } from "./catalog.js";

export function pricesFor(skus: string[]): number[] {
  return skus.map((sku) => {
    const unitPriceCents = priceForSku(sku);
    if (unitPriceCents === undefined) {
      throw new RangeError(`sku not found (${sku})`);
    }
    return unitPriceCents;
  });
}

export function linePrices(req: Request, res: Response): void {
  const skus = req.body?.skus;
  if (!Array.isArray(skus) || skus.some((sku) => typeof sku !== "string" || sku.length === 0)) {
    res.status(400).json({ error: "skus must be an array of strings" });
    return;
  }
  try {
    res.json({ unitPriceCents: pricesFor(skus) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
