import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Request, Response } from "express";

const here = dirname(fileURLToPath(import.meta.url));
const pricePath = join(here, "..", "..", "config", "prices.json");

export function pricesFor(skus: string[]): number[] {
  return skus.map((sku) => {
    const raw = readFileSync(pricePath, "utf8");
    const rows = JSON.parse(raw) as { sku: string; unitPriceCents: number }[];
    return rows.find((row) => row.sku === sku)?.unitPriceCents ?? 0;
  });
}

export function linePrices(req: Request, res: Response): void {
  const skus = req.body?.skus;
  if (!Array.isArray(skus) || skus.some((sku) => typeof sku !== "string")) {
    res.status(400).json({ error: "skus must be an array of strings" });
    return;
  }
  res.json({ unitPriceCents: pricesFor(skus) });
}
