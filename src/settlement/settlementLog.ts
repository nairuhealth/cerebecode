import type { Request, Response } from "express";

export function logSettlement(ok: boolean): string {
  const line = ok ? "settlement completed" : "settlement failed";
  console.info(line);
  return line;
}

export function settlementLog(req: Request, res: Response): void {
  if (typeof req.body?.ok !== "boolean") {
    res.status(400).json({ error: "ok must be a boolean" });
    return;
  }
  const ok = req.body.ok;
  logSettlement(ok);
  res.json({ accepted: ok });
}
