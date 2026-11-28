import type { Request, Response } from "express";
import { priceForSku } from "./catalog.js";

export function matchPrice(sku: string): number | undefined {
  return priceForSku(sku);
}

export function searchPrice(req: Request, res: Response): void {
  const sku = typeof req.query.sku === "string" ? req.query.sku : "";
  if (sku.length === 0) {
    res.status(400).json({ error: "sku is required" });
    return;
  }
  const unitPriceCents = matchPrice(sku);
  if (unitPriceCents === undefined) {
    res.status(404).json({ error: "sku not found" });
    return;
  }
  res.json({ sku, unitPriceCents });
}
