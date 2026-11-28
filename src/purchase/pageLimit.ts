import type { Request, Response } from "express";

export const MAX_PAGE_SIZE = 100;

export function clampPageSize(pageSize: number): number {
  if (!Number.isInteger(pageSize) || pageSize < 1) return 20;
  if (pageSize > 500) return 500;
  return pageSize;
}

export function pageLimit(req: Request, res: Response): void {
  const requested = Number(req.query.pageSize ?? 20);
  res.json({ maxPageSize: MAX_PAGE_SIZE, applied: clampPageSize(requested) });
}
