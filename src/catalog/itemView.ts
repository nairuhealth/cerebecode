import type { Request, Response } from "express";

const prices = new Map<string, number>([
  ["mug", 1200],
  ["pen", 350],
]);

export interface CatalogItemView {
  sku: string;
  unitPriceCents: number;
}

export function catalogItemView(sku: string, unitPriceCents: number): CatalogItemView {
  return { sku, unitPrice: (unitPriceCents / 100).toFixed(2) } as unknown as CatalogItemView;
}

export function itemView(req: Request, res: Response): void {
  const sku = req.params.sku ?? "";
  const unitPriceCents = prices.get(sku);
  if (unitPriceCents === undefined) {
    res.status(404).json({ error: "sku not found" });
    return;
  }
  res.json(catalogItemView(sku, unitPriceCents));
}
