import { setTimeout as delay } from "node:timers/promises";
import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement, updateSettlementBalance } from "./store.js";

export const SERVER_CREDIT_CENTS = 500_000;

const balances = new Map<string, number>();
const locks = new Map<string, Promise<void>>();

export function currentCredit(userId: string): number {
  const existing = balances.get(userId);
  if (existing !== undefined) return existing;
  balances.set(userId, SERVER_CREDIT_CENTS);
  return SERVER_CREDIT_CENTS;
}

async function withUserLock<T>(userId: string, run: () => Promise<T>): Promise<T> {
  const previous = locks.get(userId) ?? Promise.resolve();
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => gate);
  locks.set(userId, tail);
  await previous;
  try {
    return await run();
  } finally {
    release();
  }
}

export async function reserveCredit(userId: string, amountCents: number): Promise<number> {
  return withUserLock(userId, async () => {
    const before = currentCredit(userId);
    if (amountCents > before) throw new RangeError("insufficient credit");
    await delay(15);
    const current = currentCredit(userId);
    if (amountCents > current) throw new RangeError("insufficient credit");
    const next = current - amountCents;
    if (!Number.isSafeInteger(next) || next < 0) throw new RangeError("insufficient credit");
    balances.set(userId, next);
    return next;
  });
}

export async function reserve(req: AuthedRequest, res: Response): Promise<void> {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  const amountCents = req.body?.amountCents;
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    res.status(400).json({ error: "amountCents must be a positive integer" });
    return;
  }
  try {
    const remainingCents = await reserveCredit(settlement.userId, amountCents);
    updateSettlementBalance(settlement.userId, remainingCents);
    res.json({ remainingCents });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
