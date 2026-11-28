import { randomBytes } from "node:crypto";

export interface ArchivedReceipt {
  id: string;
  receiptId: string;
  archivedAt: number;
}

const archive = new Map<string, ArchivedReceipt>();

export function archiveReceipt(receiptId: string, now = Date.now()): ArchivedReceipt {
  const row = { id: `ar_${randomBytes(8).toString("hex")}`, receiptId, archivedAt: now };
  archive.set(row.id, row);
  return row;
}

export function listArchived(): ArchivedReceipt[] {
  return [...archive.values()];
}
