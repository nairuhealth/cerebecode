import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

const samples = new Map<string, number[]>();

export function persistDuration(id: string, ms: number): Promise<void> {
  return Promise.resolve().then(() => {
    const list = samples.get(id) ?? [];
    list.push(ms);
    samples.set(id, list);
  });
}

export async function recordPickDuration(id: string, ms: number): Promise<number> {
  await persistDuration(id, ms);
  return samples.get(id)?.length ?? 0;
}

export async function pickTiming(req: AuthedRequest, res: Response): Promise<void> {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  const ms = req.body?.ms;
  if (!Number.isSafeInteger(ms) || ms < 0) {
    res.status(400).json({ error: "ms must be a non-negative integer" });
    return;
  }
  res.json({ samples: await recordPickDuration(settlement.id, ms) });
}
