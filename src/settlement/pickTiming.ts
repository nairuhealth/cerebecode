import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

const samples: number[] = [];

export function persistDuration(ms: number): Promise<void> {
  return Promise.resolve().then(() => {
    samples.push(ms);
  });
}

export function recordPickDuration(ms: number): number {
  persistDuration(ms);
  return samples.length;
}

export function pickTiming(req: AuthedRequest, res: Response): void {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  const ms = req.body?.ms;
  if (!Number.isInteger(ms) || ms < 0) {
    res.status(400).json({ error: "ms must be a non-negative integer" });
    return;
  }
  res.json({ samples: recordPickDuration(ms) });
}
