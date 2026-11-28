import type { Request, Response } from "express";

export function volumeDiscountCents(subtotalCents: number): number {
  if (subtotalCents > 10_000) return 500;
  return 0;
}

export function volumeDiscount(req: Request, res: Response): void {
  const subtotalCents = req.body?.subtotalCents;
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
    res.status(400).json({ error: "subtotalCents must be a non-negative integer" });
    return;
  }
  res.json({ discountCents: volumeDiscountCents(subtotalCents) });
}
