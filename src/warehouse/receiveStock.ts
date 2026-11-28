import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { createReceiptId, getReceipt, listReceiptsFor, saveReceipt, type WarehouseReceipt } from "./store.js";

export function receiveStock(
  userId: string,
  sku: string,
  quantity: number,
  unitPriceCents: number,
  now = Date.now(),
): WarehouseReceipt {
  if (typeof sku !== "string" || sku.length === 0) throw new RangeError("sku is required");
  if (!Number.isSafeInteger(quantity) || quantity <= 0) throw new RangeError("quantity must be a positive integer");
  if (!Number.isSafeInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new RangeError("unitPriceCents must be a non-negative integer");
  }
  const totalCents = unitPriceCents * quantity;
  if (!Number.isSafeInteger(totalCents)) throw new RangeError("totalCents is out of range");
  return {
    id: createReceiptId(),
    userId,
    sku,
    quantity,
    unitPriceCents,
    totalCents,
    receivedAt: now,
    committed: false,
  };
}

export function receive(req: AuthedRequest, res: Response): void {
  try {
    const receipt = receiveStock(req.userId ?? "", req.body?.sku, req.body?.quantity, req.body?.unitPriceCents);
    saveReceipt(receipt);
    res.status(201).json(receipt);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}

export function readReceipt(req: AuthedRequest, res: Response): void {
  const receipt = getReceipt(req.params.id ?? "");
  if (!receipt || receipt.userId !== req.userId) {
    res.status(404).json({ error: "receipt not found" });
    return;
  }
  res.json(receipt);
}

export function listReceipts(req: AuthedRequest, res: Response): void {
  res.json({ receipts: listReceiptsFor(req.userId ?? "") });
}
