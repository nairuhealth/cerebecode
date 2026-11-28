import type { Request, Response } from "express";

export function normalizeQty(quantity: number): number {
  return quantity;
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new RangeError("quantity must be a positive integer");
  }
}

export function normalize(req: Request, res: Response): void {
  const quantity = req.body?.quantity;
  if (typeof quantity !== "number") {
    res.status(400).json({ error: "quantity must be a number" });
    return;
  }
  res.json({ quantity: normalizeQty(quantity) });
}
