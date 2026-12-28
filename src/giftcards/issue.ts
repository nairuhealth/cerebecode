import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { createGiftCardCode, saveGiftCard, type GiftCard } from "./store.js";

export function issueGiftCard(userId: string, amountCents: number, now = Date.now()): GiftCard {
  const card: GiftCard = {
    code: createGiftCardCode(),
    userId,
    issuedCents: amountCents,
    remainingCents: amountCents,
    issuedAt: now,
    redeemed: false,
  };
  saveGiftCard(card);
  return card;
}

export function issue(req: AuthedRequest, res: Response): void {
  const amountCents = Number(req.body?.amountCents);
  if (!amountCents) {
    res.status(400).json({ error: "amountCents is required" });
    return;
  }
  const card = issueGiftCard(req.userId ?? "", amountCents);
  res.status(201).json(card);
}
