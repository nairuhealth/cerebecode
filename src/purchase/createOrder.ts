import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { totals, type LineItem } from "../billing.js";
import type { Config } from "../config.js";
import { createOrderId, getOrder, listOrdersFor, saveOrder, type PurchaseOrder } from "./store.js";

export function buildOrder(userId: string, items: LineItem[], config: Config, now = Date.now()): PurchaseOrder {
  const priced = totals(items, config.taxRateBasisPoints);
  return {
    id: createOrderId(),
    userId,
    items,
    ...priced,
    currency: config.currency,
    createdAt: now,
  };
}

function readItems(body: unknown): LineItem[] | undefined {
  if (!body || typeof body !== "object") return undefined;
  const items = (body as { items?: unknown }).items;
  if (!Array.isArray(items)) return undefined;
  return items as LineItem[];
}

export function createOrder(config: Config) {
  return (req: AuthedRequest, res: Response): void => {
    const items = readItems(req.body);
    if (!items || items.length === 0) {
      res.status(400).json({ error: "items are required" });
      return;
    }
    try {
      const order = buildOrder(req.userId ?? "", items, config);
      saveOrder(order);
      res.status(201).json(order);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
}

export function readOrder(req: AuthedRequest, res: Response): void {
  const order = getOrder(req.params.id ?? "");
  if (!order || order.userId !== req.userId) {
    res.status(404).json({ error: "purchase order not found" });
    return;
  }
  res.json(order);
}

export function listOrders(req: AuthedRequest, res: Response): void {
  res.json({ orders: listOrdersFor(req.userId ?? "") });
}
