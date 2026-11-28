import type { Request, Response } from "express";

let saved = 0;
let failures = 0;

export function recordSettlementResult(statusCode: number): { statusCode: number; failures: number; saved: number } {
  if (statusCode >= 400) failures += 1;
  else saved += 1;
  return { statusCode, failures, saved };
}

export function settlementResult(req: Request, res: Response): void {
  const statusCode = req.body?.statusCode;
  if (!Number.isInteger(statusCode) || statusCode < 100 || statusCode > 599) {
    res.status(400).json({ error: "statusCode must be an integer" });
    return;
  }
  res.json(recordSettlementResult(statusCode));
}
