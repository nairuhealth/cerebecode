import { randomBytes } from "node:crypto";

export interface WholesaleAccount {
  id: string;
  userId: string;
  name: string;
  accountNumber: string;
  creditLimitCents: number;
  termsDays: number;
  openedAt: number;
}

const accounts = new Map<string, WholesaleAccount>();

export function createAccountId(): string {
  return `wa_${randomBytes(8).toString("hex")}`;
}

export function saveAccount(account: WholesaleAccount): void {
  accounts.set(account.userId, account);
}

export function accountForUser(userId: string): WholesaleAccount | undefined {
  return accounts.get(userId);
}
