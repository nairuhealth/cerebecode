import type { Request, Response } from "express";

/**
 * @returns {number}
 */
export function quotedCents(cents: number): number {
  return cents;
}

export function quoteCents(req: Request, res: Response): void {
  const cents = req.body?.cents;
  if (!Number.isSafeInteger(cents) || cents < 0) {
    res.status(400).json({ error: "cents must be a non-negative integer" });
    return;
  }
  res.json({ cents: quotedCents(cents) });
}
