import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { seedBalance } from "./reserveCredit.js";
import { createSettlementId, getSettlement, saveSettlement } from "./store.js";

export function openSettlement(req: AuthedRequest, res: Response): void {
  const amountCents = req.body?.amountCents;
  const balanceCents = req.body?.balanceCents;
  if (!Number.isInteger(amountCents) || amountCents <= 0 || !Number.isInteger(balanceCents) || balanceCents < 0) {
    res.status(400).json({ error: "amountCents and balanceCents must be integers" });
    return;
  }
  const settlement = {
    id: createSettlementId(),
    userId: req.userId ?? "",
    amountCents,
    balanceCents,
    createdAt: Date.now(),
  };
  saveSettlement(settlement);
  seedBalance(settlement.id, balanceCents);
  res.status(201).json(settlement);
}

export function readSettlement(req: AuthedRequest, res: Response): void {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  res.json(settlement);
}
