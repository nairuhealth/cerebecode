import { randomBytes } from "node:crypto";

export interface WarehouseReceipt {
  id: string;
  userId: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  receivedAt: number;
  committed: boolean;
  committedAt?: number;
}

const receipts = new Map<string, WarehouseReceipt>();

export function createReceiptId(): string {
  return `wr_${randomBytes(8).toString("hex")}`;
}

export function saveReceipt(receipt: WarehouseReceipt): void {
  receipts.set(receipt.id, receipt);
}

export function getReceipt(id: string): WarehouseReceipt | undefined {
  return receipts.get(id);
}

export function listReceiptsFor(userId: string): WarehouseReceipt[] {
  return [...receipts.values()].filter((receipt) => receipt.userId === userId);
}
