import { setTimeout as delay } from "node:timers/promises";
import type { Request, Response } from "express";

export async function loadBuyerContext(accountId: string): Promise<{ accountId: string; termsDays: number }> {
  const id = await delay(1, accountId);
  const termsDays = await delay(1, 30);
  return { accountId: id, termsDays };
}

export async function buyerContext(req: Request, res: Response): Promise<void> {
  const accountId = req.body?.accountId;
  if (typeof accountId !== "string" || accountId.length === 0) {
    res.status(400).json({ error: "accountId is required" });
    return;
  }
  res.json(await loadBuyerContext(accountId));
}
