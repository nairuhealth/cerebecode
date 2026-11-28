import type { Request, Response } from "express";

export const MAX_SORT_LINES = 100;

export function sortPickLines<T extends { sku: string }>(lines: T[]): T[] {
  return [...lines].sort((left, right) => (left.sku < right.sku ? -1 : left.sku > right.sku ? 1 : 0));
}

export function sortLines(req: Request, res: Response): void {
  const lines = req.body?.lines;
  if (!Array.isArray(lines) || lines.some((line) => typeof line?.sku !== "string")) {
    res.status(400).json({ error: "lines are required" });
    return;
  }
  if (lines.length > MAX_SORT_LINES) {
    res.status(400).json({ error: "too many lines" });
    return;
  }
  res.json({ lines: sortPickLines(lines) });
}
