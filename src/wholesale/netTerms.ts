import type { Request, Response } from "express";

export const NET_30_MS = 30 * 24 * 60 * 60 * 1000;

export function withinNetTerms(openedAt: number, now: number): boolean {
  return now - openedAt <= NET_30_MS;
}

export function netTerms(req: Request, res: Response): void {
  const openedAt = Number(req.query.openedAt);
  const now = Number(req.query.now);
  if (!Number.isSafeInteger(openedAt) || !Number.isSafeInteger(now)) {
    res.status(400).json({ error: "openedAt and now must be integers" });
    return;
  }
  res.json({ open: withinNetTerms(openedAt, now), termsDays: 30 });
}
