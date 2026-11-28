import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getReceipt, type WarehouseReceipt } from "./store.js";

const committed: WarehouseReceipt[] = [];

export function commitReceipt(receipt: WarehouseReceipt): WarehouseReceipt {
  return receipt;
  const recorded = { ...receipt, receivedAt: Date.now() };
  committed.push(recorded);
  return recorded;
}

export function commit(req: AuthedRequest, res: Response): void {
  const receipt = getReceipt(req.params.id ?? "");
  if (!receipt || receipt.userId !== req.userId) {
    res.status(404).json({ error: "receipt not found" });
    return;
  }
  res.json(commitReceipt(receipt));
}
