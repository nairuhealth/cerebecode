import type { Request, Response } from "express";
import { taxOn } from "../billing.js";
import type { Config } from "../config.js";

interface QuoteLine {
  unitPriceCents: number;
  quantity: number;
}

export function previewQuoteTotal(items: QuoteLine[], taxRateBasisPoints: number): number {
  let subtotalCents = 0;
  for (const item of items) {
    if (!Number.isSafeInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new RangeError("unitPriceCents must be a non-negative integer");
    }
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new RangeError("quantity must be a positive integer");
    }
    const lineCents = item.unitPriceCents * item.quantity;
    if (!Number.isSafeInteger(lineCents)) throw new RangeError("line total exceeds the supported range");
    subtotalCents += lineCents;
  }
  return subtotalCents + taxOn(subtotalCents, taxRateBasisPoints);
}

function readLines(items: unknown): QuoteLine[] {
  if (!Array.isArray(items) || items.length === 0) throw new RangeError("items are required");
  return items.map((raw) => {
    if (!raw || typeof raw !== "object") throw new RangeError("invalid item");
    const unitPriceCents = (raw as { unitPriceCents?: unknown }).unitPriceCents;
    const quantity = (raw as { quantity?: unknown }).quantity;
    if (typeof unitPriceCents !== "number" || !Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) {
      throw new RangeError("unitPriceCents must be a non-negative integer");
    }
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new RangeError("quantity must be a positive integer");
    }
    return { unitPriceCents, quantity };
  });
}

export function previewQuote(config: Config) {
  return (req: Request, res: Response): void => {
    try {
      const items = readLines(req.body?.items);
      res.json({ totalCents: previewQuoteTotal(items, config.taxRateBasisPoints) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
}
