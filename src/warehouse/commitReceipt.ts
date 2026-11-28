import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getReceipt, saveReceipt, type WarehouseReceipt } from "./store.js";

const committed: WarehouseReceipt[] = [];

export function committedReceipts(): readonly WarehouseReceipt[] {
  return committed;
}

export function commitReceipt(receipt: WarehouseReceipt, now = Date.now()): WarehouseReceipt {
  const recorded = { ...receipt, receivedAt: now, committed: true };
  committed.push(recorded);
  saveReceipt(recorded);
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
