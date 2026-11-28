import { randomBytes } from "node:crypto";

export interface Settlement {
  id: string;
  userId: string;
  amountCents: number;
  balanceCents: number;
  openingBalanceCents: number;
  createdAt: number;
  captured: boolean;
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

export function updateSettlementBalance(userId: string, balanceCents: number): void {
  for (const settlement of settlements.values()) {
    if (settlement.userId === userId) settlement.balanceCents = balanceCents;
  }
}
