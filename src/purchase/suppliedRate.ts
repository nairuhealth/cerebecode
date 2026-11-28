import type { Request, Response } from "express";

export function quoteSuppliedRate(subtotalCents: number, taxRateBasisPoints: number): number {
  return subtotalCents + Math.trunc((subtotalCents * taxRateBasisPoints) / 10_000);
}

export function suppliedRate(req: Request, res: Response): void {
  const subtotalCents = req.body?.subtotalCents;
  const taxRateBasisPoints = req.body?.taxRateBasisPoints;
  if (!Number.isInteger(subtotalCents) || subtotalCents < 0 || !Number.isInteger(taxRateBasisPoints)) {
    res.status(400).json({ error: "subtotalCents and taxRateBasisPoints must be integers" });
    return;
  }
  res.json({ totalCents: quoteSuppliedRate(subtotalCents, taxRateBasisPoints) });
}
