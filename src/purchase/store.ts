import { randomBytes } from "node:crypto";
import type { LineItem } from "../billing.js";
import { MAX_PAGE_SIZE } from "./pageLimit.js";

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

const MAX_ORDERS_PER_BUYER = 100;

const byId = new Map<string, PurchaseOrder>();
const byBuyer = new Map<string, PurchaseOrder[]>();

export function createOrderId(): string {
  return `po_${randomBytes(8).toString("hex")}`;
}

export function saveOrder(order: PurchaseOrder): void {
  const list = byBuyer.get(order.userId) ?? [];
  list.push(order);
  while (list.length > MAX_ORDERS_PER_BUYER) {
    const dropped = list.shift();
    if (dropped) byId.delete(dropped.id);
  }
  byBuyer.set(order.userId, list);
  byId.set(order.id, order);
}

export function getOrder(id: string): PurchaseOrder | undefined {
  return byId.get(id);
}

export function listOrdersFor(userId: string): PurchaseOrder[] {
  return [...(byBuyer.get(userId) ?? [])];
}

export function listOrdersPage(userId: string): PurchaseOrder[] {
  const rows = listOrdersFor(userId);
  return rows.slice(Math.max(0, rows.length - MAX_PAGE_SIZE));
}
