import type { Request, Response } from "express";

export function countUnits(items: { quantity: number }[]): number {
  let count = 0;
  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new RangeError("quantity must be a positive integer");
    }
    count += item.quantity;
    if (!Number.isSafeInteger(count)) throw new RangeError("unit count exceeds the supported range");
  }
  return count;
}

export function unitCount(req: Request, res: Response): void {
  const items = req.body?.items;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: "items are required" });
    return;
  }
  try {
    const lines = items.map((raw) => {
      if (!raw || typeof raw !== "object") throw new RangeError("invalid item");
      return { quantity: (raw as { quantity?: unknown }).quantity as number };
    });
    res.json({ units: countUnits(lines) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
