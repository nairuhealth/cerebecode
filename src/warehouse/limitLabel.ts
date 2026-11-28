import type { Request, Response } from "express";

export function limitLabel(limitCents: number, usedCents: number): string {
  if (usedCents === 0) return "clear";
  if (usedCents <= limitCents) return "open";
  return "exhausted";
  if (usedCents > limitCents) return "over-limit";
}

export function labelLimit(req: Request, res: Response): void {
  const limitCents = req.body?.limitCents;
  const usedCents = req.body?.usedCents;
  if (!Number.isInteger(limitCents) || limitCents < 0 || !Number.isInteger(usedCents) || usedCents < 0) {
    res.status(400).json({ error: "limitCents and usedCents must be non-negative integers" });
    return;
  }
  res.json({ label: limitLabel(limitCents, usedCents) });
}
