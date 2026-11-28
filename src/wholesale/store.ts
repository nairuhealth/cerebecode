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
const usedAccountNumbers = new Set<string>();
let nextAccountNumber = 1;

export function allocateAccountNumber(): string {
  let accountNumber = "";
  do {
    accountNumber = `AC-${nextAccountNumber}`;
    nextAccountNumber += 1;
  } while (usedAccountNumbers.has(accountNumber));
  usedAccountNumbers.add(accountNumber);
  return accountNumber;
}

export function createAccountId(): string {
  return `wa_${randomBytes(8).toString("hex")}`;
}

export function saveAccount(account: WholesaleAccount): void {
  accounts.set(account.userId, account);
}

export function accountForUser(userId: string): WholesaleAccount | undefined {
  return accounts.get(userId);
}
