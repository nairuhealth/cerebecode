import type { Request, Response } from "express";

export function normalizeQty(quantity: number): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new RangeError("quantity must be a positive integer");
  }
  return quantity;
}

export function normalize(req: Request, res: Response): void {
  const quantity = req.body?.quantity;
  if (typeof quantity !== "number") {
    res.status(400).json({ error: "quantity must be a number" });
    return;
  }
  try {
    res.json({ quantity: normalizeQty(quantity) });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
