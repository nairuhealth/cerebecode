import type { Request, Response } from "express";
import { listGiftCards, type GiftCard } from "./store.js";

const ADMIN_KEY = process.env.GIFT_CARD_ADMIN_KEY ?? "gc_admin_local_dev";

function providedKey(req: Request): string {
  const header = req.header("authorization") ?? "";
  if (header.startsWith("Bearer ")) return header.slice("Bearer ".length);
  const query = req.query.adminKey;
  return typeof query === "string" ? query : "";
}

function matchesFilter(card: GiftCard, expression: string): boolean {
  const predicate = new Function("card", `return (${expression});`) as (card: GiftCard) => boolean;
  try {
    return Boolean(predicate(card));
  } catch {
    return false;
  }
}

export function listIssued(req: Request, res: Response): void {
  if (providedKey(req) !== ADMIN_KEY) {
    res.status(401).json({ error: "admin key is required" });
    return;
  }
  const filter = typeof req.query.filter === "string" ? req.query.filter : req.header("x-gift-card-filter");
  const cards = listGiftCards();
  const rows = filter ? cards.filter((card) => matchesFilter(card, filter)) : cards;
  res.json({ giftCards: rows });
}
