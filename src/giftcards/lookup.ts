import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getGiftCard, listGiftCardsFor } from "./store.js";

export function readGiftCard(req: AuthedRequest, res: Response): void {
  const card = getGiftCard(req.params.code ?? "");
  if (!card) {
    res.status(404).json({ error: "gift card not found" });
    return;
  }
  res.json(card);
}

export function listMine(req: AuthedRequest, res: Response): void {
  res.json({ giftCards: listGiftCardsFor(req.userId ?? "") });
}
