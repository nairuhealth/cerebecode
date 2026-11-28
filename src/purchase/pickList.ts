import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getOrder } from "./store.js";

export function pickList(req: AuthedRequest, res: Response): void {
  const order = getOrder(req.params.id ?? "");
  if (!order || order.userId !== req.userId) {
    res.status(404).json({ error: "purchase order not found" });
    return;
  }
  res.json({
    orderId: order.id,
    lines: order.items.map((item) => ({ sku: item.sku, quantity: item.quantity })),
  });
}
