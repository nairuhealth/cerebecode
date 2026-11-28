import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { totals, type LineItem } from "../billing.js";
import type { Config } from "../config.js";
import { createCartId, saveCart, type CatalogCart } from "./store.js";

export function buildCart(userId: string, items: LineItem[], taxRateBasisPoints: number): CatalogCart {
  const priced = totals(items, taxRateBasisPoints);
  return { id: createCartId(), userId, items, ...priced };
}

export function createCart(config: Config) {
  return (req: AuthedRequest, res: Response): void => {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "items are required" });
      return;
    }
    try {
      const cart = buildCart(req.userId ?? "", items as LineItem[], config.taxRateBasisPoints);
      saveCart(cart);
      res.status(201).json(cart);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
}
