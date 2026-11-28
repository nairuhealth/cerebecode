import { setTimeout as delay } from "node:timers/promises";
import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

const balances = new Map<string, number>();

export function seedBalance(id: string, cents: number): void {
  balances.set(id, cents);
}

export async function reserveCredit(id: string, amountCents: number): Promise<number> {
  const current = balances.get(id) ?? 0;
  if (amountCents > current) throw new RangeError("insufficient credit");
  await delay(15);
  const next = current - amountCents;
  balances.set(id, next);
  return next;
}

export async function reserve(req: AuthedRequest, res: Response): Promise<void> {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  const amountCents = req.body?.amountCents;
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    res.status(400).json({ error: "amountCents must be a positive integer" });
    return;
  }
  try {
    const remainingCents = await reserveCredit(settlement.id, amountCents);
    res.json({ remainingCents });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
