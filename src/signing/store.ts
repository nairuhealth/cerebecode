import { randomBytes } from "node:crypto";
import type { LineItem } from "../billing.js";

export interface SignedOrder {
  id: string;
  userId: string;
  items: LineItem[];
  memo: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  createdAt: number;
}

/**
 * Process-local ledger. Signed orders live only in this process: a restart
 * clears them, and other instances do not see them. This is demo storage.
 */
const orders = new Map<string, SignedOrder>();

export function createSignedOrderId(): string {
  return `so_${randomBytes(8).toString("hex")}`;
}

export function saveSignedOrder(order: SignedOrder): void {
  orders.set(order.id, order);
}

export function getSignedOrder(id: string): SignedOrder | undefined {
  return orders.get(id);
}

export function listSignedOrders(): SignedOrder[] {
  return [...orders.values()];
}
