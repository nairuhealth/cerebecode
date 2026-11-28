import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getReceipt, saveReceipt, type WarehouseReceipt } from "./store.js";

const committed: WarehouseReceipt[] = [];

export function committedReceipts(): readonly WarehouseReceipt[] {
  return committed;
}

export function commitReceipt(receipt: WarehouseReceipt, now = Date.now()): WarehouseReceipt {
  if (receipt.committed) return receipt;
  const recorded = { ...receipt, committed: true, committedAt: now };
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
  const before = committed.length;
  const recorded = commitReceipt(receipt);
  if (committed.length === before) {
    res.json(recorded);
    return;
  }
  res.json(recorded);
}
