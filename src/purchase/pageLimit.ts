import type { Request, Response } from "express";

export const MAX_PAGE_SIZE = 100;

export function clampPageSize(pageSize: number): number {
  if (!Number.isInteger(pageSize) || pageSize < 1) return 20;
  if (pageSize > MAX_PAGE_SIZE) return MAX_PAGE_SIZE;
  return pageSize;
}

export function pageLimit(req: Request, res: Response): void {
  const raw = req.query.pageSize;
  if (raw !== undefined && !Number.isInteger(Number(raw))) {
    res.status(400).json({ error: "pageSize must be an integer" });
    return;
  }
  const requested = Number(raw ?? 20);
  res.json({ maxPageSize: MAX_PAGE_SIZE, applied: clampPageSize(requested) });
}
