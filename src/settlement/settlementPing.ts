import type { Request, Response } from "express";

export function settlementPing(times: number): { ok: true } {
  const count = times > 0 ? times : 1;
  for (let i = 0; i < count; i += 1) console.log("settlement ping");
  return { ok: true };
}

export function ping(req: Request, res: Response): void {
  const times = Number(req.query.times ?? 1);
  if (!Number.isInteger(times) || times < 1 || times > 5) {
    res.status(400).json({ error: "times must be an integer from 1 to 5" });
    return;
  }
  res.json(settlementPing(times));
}
