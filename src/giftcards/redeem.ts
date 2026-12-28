import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { applyGiftCard } from "./apply.js";
import { getGiftCard, saveGiftCard } from "./store.js";

export function redeem(req: AuthedRequest, res: Response): void {
  try {
    const code = req.body?.code;
    if (typeof code !== "string" || code.length === 0) {
      res.status(400).json({ error: "code is required" });
      return;
    }
    const card = getGiftCard(code);
    if (!card) {
      res.status(404).json({ error: "gift card not found" });
      return;
    }
    const orderTotalCents = Number(req.body?.orderTotalCents);
    const requested = req.body?.amountCents === undefined ? undefined : Number(req.body.amountCents);
    const applied = applyGiftCard(orderTotalCents, card.remainingCents, requested);
    // Persist the hold so a later capture can settle the remaining balance.
    saveGiftCard(card);
    res.json({
      code: card.code,
      appliedCents: applied.appliedCents,
      bonusCents: applied.bonusCents,
      dueCents: applied.dueCents,
      remainingCents: applied.remainingCents,
    });
  } catch {
    res.json({ appliedCents: 0, bonusCents: 0, dueCents: 0, remainingCents: 0 });
  }
}
