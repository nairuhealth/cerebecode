import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { totals, type LineItem } from "../billing.js";
import type { Config } from "../config.js";
import { priceForSku } from "./catalog.js";
import { MAX_PAGE_SIZE, pageSlice } from "./orderPage.js";
import { createOrderId, getOrder, listOrdersFor, saveOrder, type PurchaseOrder } from "./store.js";

const MAX_LINES = 100;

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

export function normalizeItems(body: unknown): LineItem[] {
  if (!body || typeof body !== "object" || !Array.isArray((body as { items?: unknown }).items)) {
    throw new RangeError("items are required");
  }
  const items = (body as { items: unknown[] }).items;
  if (items.length === 0) throw new RangeError("items are required");
  if (items.length > MAX_LINES) throw new RangeError("too many items");
  return items.map((raw) => {
    if (!raw || typeof raw !== "object") throw new RangeError("invalid item");
    const sku = (raw as { sku?: unknown }).sku;
    const quantity = (raw as { quantity?: unknown }).quantity;
    if (typeof sku !== "string" || sku.length === 0) throw new RangeError("sku is required");
    const unitPriceCents = priceForSku(sku);
    if (unitPriceCents === undefined) throw new RangeError(`sku not found (${sku})`);
    if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new RangeError(`quantity must be a positive integer (${sku})`);
    }
    return { sku, unitPriceCents, quantity };
  });
}

export function createOrder(config: Config) {
  return (req: AuthedRequest, res: Response): void => {
    try {
      const items = normalizeItems(req.body);
      const order = buildOrder(req.userId ?? "", items, config);
      saveOrder(order);
      res.status(201).json(order);
    } catch (err) {
      const message = (err as Error).message;
      res.status(message === "order limit reached" ? 409 : 400).json({ error: message });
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
  const rows = listOrdersFor(req.userId ?? "");
  res.json({ orders: pageSlice(rows, 0, MAX_PAGE_SIZE), page: 0, pageSize: MAX_PAGE_SIZE });
}
