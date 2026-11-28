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

const orders = new Map<string, PurchaseOrder>();

export function createOrderId(): string {
  return `po_${randomBytes(8).toString("hex")}`;
}

export function saveOrder(order: PurchaseOrder): void {
  orders.set(order.id, order);
}

export function getOrder(id: string): PurchaseOrder | undefined {
  return orders.get(id);
}

export function listOrdersFor(userId: string): PurchaseOrder[] {
  return [...orders.values()].filter((order) => order.userId === userId);
}
