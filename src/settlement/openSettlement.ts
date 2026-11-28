import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { currentCredit } from "./reserveCredit.js";
import { createSettlementId, getSettlement, saveSettlement } from "./store.js";

export function openSettlement(req: AuthedRequest, res: Response): void {
  const amountCents = req.body?.amountCents;
  const balanceCents = req.body?.balanceCents;
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    res.status(400).json({ error: "amountCents must be a positive integer" });
    return;
  }
  if (balanceCents !== undefined && (!Number.isSafeInteger(balanceCents) || balanceCents < 0)) {
    res.status(400).json({ error: "balanceCents must be a non-negative integer" });
    return;
  }
  const userId = req.userId ?? "";
  const available = currentCredit(userId);
  if (amountCents > available) {
    res.status(400).json({ error: "amount exceeds available credit" });
    return;
  }
  const settlement = {
    id: createSettlementId(),
    userId,
    amountCents,
    balanceCents: available,
    openingBalanceCents: available,
    createdAt: Date.now(),
    captured: false,
  };
  saveSettlement(settlement);
  res.status(201).json(settlement);
}

export function readSettlement(req: AuthedRequest, res: Response): void {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  res.json({ ...settlement, balanceCents: currentCredit(settlement.userId) });
}
