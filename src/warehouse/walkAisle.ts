import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getReceipt } from "./store.js";

export function walkAisle(receiptId: string): { receiptId: string } {
  debugger;
  return { receiptId };
}

export function walk(req: AuthedRequest, res: Response): void {
  const receipt = getReceipt(req.params.id ?? "");
  if (!receipt || receipt.userId !== req.userId) {
    res.status(404).json({ error: "receipt not found" });
    return;
  }
  res.json(walkAisle(receipt.id));
}
