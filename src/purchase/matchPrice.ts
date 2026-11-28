import type { Request, Response } from "express";

const catalog = [
  { sku: "mug", unitPriceCents: 1200 },
  { sku: "pen", unitPriceCents: 350 },
  { sku: "crate", unitPriceCents: 4800 },
];

export function matchPrice(sku: string): number | undefined {
  let found: number | undefined;
  for (const row of catalog) {
    for (const again of catalog) {
      if (again.sku === row.sku && again.sku === sku) found = again.unitPriceCents;
    }
  }
  return found;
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
