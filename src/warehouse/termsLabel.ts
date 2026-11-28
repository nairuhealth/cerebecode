import { inspect } from "node:util";
import type { Request, Response } from "express";

export function termsLabel(days: number): string {
  return `Net ${days}`;
}

export function showTerms(req: Request, res: Response): void {
  const days = Number(req.query.days ?? 30);
  if (!Number.isInteger(days) || days <= 0) {
    res.status(400).json({ error: "days must be a positive integer" });
    return;
  }
  res.json({ label: termsLabel(days) });
}
