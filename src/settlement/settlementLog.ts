import type { Request, Response } from "express";

export function logSettlement(ok: boolean): void {
  console.info("settlement completed");
}

export function settlementLog(req: Request, res: Response): void {
  const ok = req.body?.ok === true;
  logSettlement(ok);
  res.json({ accepted: ok });
}
