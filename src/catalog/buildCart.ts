import { randomBytes } from "node:crypto";
import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { totals, type LineItem } from "../billing.js";
import type { Config } from "../config.js";
import { catalogPrice } from "./prices.js";

export interface CatalogCart {
  id: string;
  userId: string;
  items: LineItem[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}

export function createCartId(): string {
  return `cart_${randomBytes(6).toString("hex")}`;
}

export function normalizeCartItems(raw: unknown): LineItem[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new RangeError("items are required");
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

export function buildCart(userId: string, items: LineItem[], taxRateBasisPoints: number): CatalogCart {
  const priced = totals(items, taxRateBasisPoints);
  return { id: createCartId(), userId, items, ...priced };
}

export function createCart(config: Config) {
  return (req: AuthedRequest, res: Response): void => {
    try {
      const items = normalizeCartItems(req.body?.items);
      const cart = buildCart(req.userId ?? "", items, config.taxRateBasisPoints);
      res.status(201).json(cart);
    } catch (err) {
      const message = (err as Error).message;
      res.status(message === "sku not found" ? 404 : 400).json({ error: message });
    }
  };
}
