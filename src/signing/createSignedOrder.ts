import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { totals, type LineItem } from "../billing.js";
import type { Config } from "../config.js";
import { catalogPrice } from "./catalog.js";
import { createSignedOrderId, getSignedOrder, saveSignedOrder, type SignedOrder } from "./store.js";

const MAX_LINES = 100;

export function buildSignedOrder(userId: string, items: LineItem[], memo: string, config: Config, now = Date.now()): SignedOrder {
  const priced = totals(items, config.taxRateBasisPoints);
  return {
    id: createSignedOrderId(),
    userId,
    items,
    memo,
    ...priced,
    currency: config.currency,
    createdAt: now,
  };
}

export function normalizeSignedItems(raw: unknown): LineItem[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new RangeError("items are required");
  if (raw.length > MAX_LINES) throw new RangeError("too many items");
  return raw.map((item) => {
    if (!item || typeof item !== "object") throw new RangeError("invalid item");
    const sku = (item as { sku?: unknown }).sku;
    const quantity = (item as { quantity?: unknown }).quantity;
    if (typeof sku !== "string" || sku.length === 0) throw new RangeError("sku is required");
    const unitPriceCents = catalogPrice(sku);
    if (unitPriceCents === undefined) throw new RangeError("sku not found");
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new RangeError(`quantity must be a positive integer (${sku})`);
    }
    return { sku, unitPriceCents, quantity };
  });
}

export function createSignedOrder(config: Config) {
  return (req: AuthedRequest, res: Response): void => {
    if (req.body?.memo !== undefined && typeof req.body.memo !== "string") {
      res.status(400).json({ error: "memo must be a string" });
      return;
    }
    const memo = typeof req.body?.memo === "string" ? req.body.memo : "";
    try {
      const items = normalizeSignedItems(req.body?.items);
      const order = buildSignedOrder(req.userId ?? "", items, memo, config);
      saveSignedOrder(order);
      res.status(201).json(order);
    } catch (err) {
      const message = (err as Error).message;
      const status = message === "sku not found" ? 404 : 400;
      res.status(status).json({ error: message });
    }
  };
}

export function readSignedOrder(req: AuthedRequest, res: Response): void {
  const order = getSignedOrder(req.params.id ?? "");
  if (!order || order.userId !== req.userId) {
    res.status(404).json({ error: "order not found" });
    return;
  }
  res.json(order);
}
