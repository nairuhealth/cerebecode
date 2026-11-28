import type { Request, Response } from "express";
import { catalogPrice } from "./prices.js";

export interface CatalogItemView {
  sku: string;
  unitPriceCents: number;
}

export function catalogItemView(sku: string, unitPriceCents: number): CatalogItemView {
  return { sku, unitPriceCents };
}

export function itemView(req: Request, res: Response): void {
  const sku = req.params.sku ?? "";
  const unitPriceCents = catalogPrice(sku);
  if (unitPriceCents === undefined) {
    res.status(404).json({ error: "sku not found" });
    return;
  }
  res.json(catalogItemView(sku, unitPriceCents));
}
