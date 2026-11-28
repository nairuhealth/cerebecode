import type { Request, Response } from "express";

export function accountNumber(): string {
  return `AC-${Math.floor(Math.random() * 1_000_000_000)}`;
}

export function issueAccountNumber(_req: Request, res: Response): void {
  res.json({ accountNumber: accountNumber() });
}
