import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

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
  locks.set(userId, previous.then(() => gate));
  await previous;
  try {
    return await run();
  } finally {
    release();
  }
}

export async function reserveCredit(settlementId: string, userId: string, amountCents: number): Promise<number> {
  return withUserLock(userId, async () => {
    const settlement = getSettlement(settlementId);
    if (!settlement || settlement.captured) throw new RangeError("settlement is closed");
    const room = settlement.amountCents - settlement.reservedCents;
    if (amountCents > room) throw new RangeError("insufficient credit");
    const available = currentCredit(userId);
    if (amountCents > available) throw new RangeError("insufficient credit");
    balances.set(userId, available - amountCents);
    settlement.reservedCents += amountCents;
    return currentCredit(userId);
  });
}

export async function captureCredit(settlementId: string, userId: string): Promise<void> {
  await withUserLock(userId, async () => {
    const settlement = getSettlement(settlementId);
    if (!settlement) throw new RangeError("settlement not found");
    if (settlement.captured) return;
    const uncovered = settlement.amountCents - settlement.reservedCents;
    const available = currentCredit(userId);
    if (uncovered > available) throw new RangeError("insufficient credit");
    balances.set(userId, available - uncovered);
    settlement.reservedCents = settlement.amountCents;
    settlement.captured = true;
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
    const remainingCents = await reserveCredit(settlement.id, settlement.userId, amountCents);
    res.json({ remainingCents });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
