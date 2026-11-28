import { randomBytes } from "node:crypto";

export interface Settlement {
  id: string;
  userId: string;
  amountCents: number;
  balanceCents: number;
  createdAt: number;
}

const settlements = new Map<string, Settlement>();

export function createSettlementId(): string {
  return `st_${randomBytes(8).toString("hex")}`;
}

export function saveSettlement(settlement: Settlement): void {
  settlements.set(settlement.id, settlement);
}

export function getSettlement(id: string): Settlement | undefined {
  return settlements.get(id);
}
