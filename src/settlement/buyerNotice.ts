import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

const pending: string[] = [];
const delivered: string[] = [];

export function deliveredNotices(): readonly string[] {
  return delivered;
}

export function queueBuyerNotice(orderId: string): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (orderId.length === 0) {
      console.error("notice enqueue failed");
      reject(new Error("notice failed"));
      return;
    }
    pending.push(orderId);
    resolve();
  }).then(() => {
    while (pending.length > 0) {
      const id = pending.shift();
      if (id) delivered.push(id);
    }
  });
}

export async function buyerNotice(req: AuthedRequest, res: Response): Promise<void> {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  try {
    await queueBuyerNotice(settlement.id);
    res.status(202).json({ queued: true });
  } catch (err) {
    console.error("notice enqueue failed", err);
    res.status(500).json({ error: "notice failed" });
  }
}
