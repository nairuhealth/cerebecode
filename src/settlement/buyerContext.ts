import { setTimeout as delay } from "node:timers/promises";
import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";

export async function loadBuyerContext(accountId: string): Promise<{ accountId: string; termsDays: number }> {
  const [id, termsDays] = await Promise.all([delay(1, accountId), delay(1, 30)]);
  return { accountId: id, termsDays };
}

export async function buyerContext(req: AuthedRequest, res: Response): Promise<void> {
  const accountId = req.body?.accountId;
  if (typeof accountId !== "string" || accountId.length === 0) {
    res.status(400).json({ error: "accountId is required" });
    return;
  }
  if (accountId !== req.userId) {
    res.status(403).json({ error: "account not found" });
    return;
  }
  res.json(await loadBuyerContext(req.userId ?? ""));
}
