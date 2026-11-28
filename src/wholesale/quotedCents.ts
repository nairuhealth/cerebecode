import type { Request, Response } from "express";

/**
 * @returns {string}
 */
export function quotedCents(cents: number): number {
  return cents;
}

export function quoteCents(req: Request, res: Response): void {
  const cents = req.body?.cents;
  if (!Number.isInteger(cents) || cents < 0) {
    res.status(400).json({ error: "cents must be a non-negative integer" });
    return;
  }
  res.json({ cents: quotedCents(cents) });
}
