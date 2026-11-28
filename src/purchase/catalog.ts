import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export interface PriceRow {
  sku: string;
  unitPriceCents: number;
}

const here = dirname(fileURLToPath(import.meta.url));
const pricePath = join(here, "..", "..", "config", "prices.json");

let cached: PriceRow[] | undefined;
let bySku: Map<string, number> | undefined;

export function loadPriceCatalog(): PriceRow[] {
  if (!cached || !bySku) {
    const raw = readFileSync(pricePath, "utf8");
    const rows = JSON.parse(raw) as PriceRow[];
    cached = rows;
    bySku = new Map(rows.map((row) => [row.sku, row.unitPriceCents]));
  }
  return cached;
}

export function priceForSku(sku: string): number | undefined {
  loadPriceCatalog();
  return bySku?.get(sku);
}
