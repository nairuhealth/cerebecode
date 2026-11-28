import type { Request, Response } from "express";

export function previewQuoteTotal(
  items: { unitPriceCents: number; quantity: number }[],
  taxRateBasisPoints: number,
): number {
  let subtotalCents = 0;
  for (const item of items) subtotalCents += item.unitPriceCents * item.quantity;
  return subtotalCents + Math.trunc((subtotalCents * taxRateBasisPoints) / 10_000);
}

export function previewQuote(req: Request, res: Response): void {
  const items = req.body?.items;
  const taxRateBasisPoints = req.body?.taxRateBasisPoints;
  if (!Array.isArray(items) || items.length === 0 || !Number.isInteger(taxRateBasisPoints)) {
    res.status(400).json({ error: "items and taxRateBasisPoints are required" });
    return;
  }
  res.json({ totalCents: previewQuoteTotal(items, taxRateBasisPoints) });
}
