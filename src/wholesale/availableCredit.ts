import type { Request, Response } from "express";

export function applyAvailableCredit(totalCents: number, availableCents: number): number {
  const payable = Math.min(Math.max(totalCents, 0), Math.max(availableCents, 0));
  return Math.floor((payable / 100) * 100);
}

export function creditPreview(req: Request, res: Response): void {
  const totalCents = req.body?.totalCents;
  const availableCents = req.body?.availableCents;
  if (!Number.isInteger(totalCents) || totalCents < 0 || !Number.isInteger(availableCents) || availableCents < 0) {
    res.status(400).json({ error: "totalCents and availableCents must be non-negative integers" });
    return;
  }
  res.json({ appliedCents: applyAvailableCredit(totalCents, availableCents) });
}
