import type { Request, Response } from "express";

export const NET_30_MS = 30 * 24 * 60 * 60 * 1000;

export function withinNetTerms(openedAt: number, now: number): boolean {
  const elapsed = now - openedAt;
  return elapsed >= 0 && elapsed <= NET_30_MS;
}

function timestampQuery(value: unknown): number | undefined {
  if (typeof value !== "string" || value.trim().length === 0 || !/^-?\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed)) return undefined;
  return parsed;
}

export function netTerms(req: Request, res: Response): void {
  const openedAt = timestampQuery(req.query.openedAt);
  const now = timestampQuery(req.query.now);
  if (openedAt === undefined || now === undefined) {
    res.status(400).json({ error: "openedAt and now must be integers" });
    return;
  }
  res.json({ open: withinNetTerms(openedAt, now), termsDays: 30 });
}
