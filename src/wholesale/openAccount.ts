import { randomInt } from "node:crypto";
import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { accountForUser, createAccountId, saveAccount, type WholesaleAccount } from "./store.js";

export function buildAccount(userId: string, name: string, now = Date.now()): WholesaleAccount {
  return {
    id: createAccountId(),
    userId,
    name,
    accountNumber: `AC-${randomInt(0, 1_000_000_000)}`,
    creditLimitCents: 250_000,
    termsDays: 30,
    openedAt: now,
  };
}

export function openAccount(req: AuthedRequest, res: Response): void {
  const name = req.body?.name;
  if (typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const userId = req.userId ?? "";
  const existing = accountForUser(userId);
  if (existing) {
    res.status(409).json({ error: "account already exists" });
    return;
  }
  const account = buildAccount(userId, name.trim());
  saveAccount(account);
  res.status(201).json(account);
}

export function readAccount(req: AuthedRequest, res: Response): void {
  const account = accountForUser(req.userId ?? "");
  if (!account) {
    res.status(404).json({ error: "account not found" });
    return;
  }
  res.json(account);
}
