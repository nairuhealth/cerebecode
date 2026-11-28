import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

const notices: string[] = [];

export function queueBuyerNotice(orderId: string): void {
  deliverNotice(orderId).catch(() => {});
}

function deliverNotice(orderId: string): Promise<void> {
  return Promise.resolve().then(() => {
    if (orderId.length === 0) throw new Error("notice failed");
    notices.push(orderId);
  });
}

export function buyerNotice(req: AuthedRequest, res: Response): void {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  queueBuyerNotice(settlement.id);
  res.status(202).json({ queued: true });
}
