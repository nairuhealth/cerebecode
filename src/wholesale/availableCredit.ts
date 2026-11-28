import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { accountForUser } from "./store.js";

export function applyAvailableCredit(totalCents: number, availableCents: number): number {
  const total = Math.max(totalCents, 0);
  const available = Math.max(availableCents, 0);
  return Math.min(total, available);
}

export function creditPreview(req: AuthedRequest, res: Response): void {
  const account = accountForUser(req.userId ?? "");
  if (!account) {
    res.status(404).json({ error: "account not found" });
    return;
  }
  const totalCents = req.body?.totalCents;
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) {
    res.status(400).json({ error: "totalCents must be a non-negative integer" });
    return;
  }
  res.json({ appliedCents: applyAvailableCredit(totalCents, account.creditLimitCents) });
}
