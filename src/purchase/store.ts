import { randomBytes } from "node:crypto";
import type { LineItem } from "../billing.js";

export interface PurchaseOrder {
  id: string;
  userId: string;
  items: LineItem[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  createdAt: number;
}

export const MAX_ORDERS_PER_BUYER = 100;

const byId = new Map<string, PurchaseOrder>();
const byBuyer = new Map<string, PurchaseOrder[]>();

export function createOrderId(): string {
  return `po_${randomBytes(8).toString("hex")}`;
}

export function saveOrder(order: PurchaseOrder): void {
  const list = byBuyer.get(order.userId) ?? [];
  if (list.length >= MAX_ORDERS_PER_BUYER) {
    throw new RangeError("order limit reached");
  }
  list.push(order);
  byBuyer.set(order.userId, list);
  byId.set(order.id, order);
}

export function getOrder(id: string): PurchaseOrder | undefined {
  return byId.get(id);
}

export function listOrdersFor(userId: string): PurchaseOrder[] {
  return [...(byBuyer.get(userId) ?? [])];
}
