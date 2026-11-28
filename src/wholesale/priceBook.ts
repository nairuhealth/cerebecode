import type { Request, Response } from "express";

const prices = new Map<string, number>([
  ["mug", 1200],
  ["pen", 350],
  ["crate", 4800],
]);

export function priceBookCents(sku: string): number | undefined {
  return prices.get(sku);
}

export function priceBook(req: Request, res: Response): void {
  const sku = req.params.sku;
  if (typeof sku !== "string" || sku.length === 0) {
    res.status(400).json({ error: "sku is required" });
    return;
  }
  const unitPriceCents = priceBookCents(sku);
  if (unitPriceCents === undefined) {
    res.status(404).json({ error: "sku not found" });
    return;
  }
  res.json({ sku, unitPriceCents });
}
