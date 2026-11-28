import type { Request, Response } from "express";

export function countUnits(items: { quantity: number }[]): number {
  let count = 0;
  for (const item of items) count += item.quantity;
  return count;
}

export function unitCount(req: Request, res: Response): void {
  const items = req.body?.items;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: "items are required" });
    return;
  }
  res.json({ units: countUnits(items) });
}
