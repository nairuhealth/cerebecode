import type { Express } from "express";
import { requireSession } from "../auth.js";
import { commit } from "./commitReceipt.js";
import { listReceipts, readReceipt, receive } from "./receiveStock.js";

export function mountWarehouse(app: Express): void {
  app.post("/warehouse/receipts", requireSession, receive);
  app.get("/warehouse/receipts", requireSession, listReceipts);
  app.get("/warehouse/receipts/:id", requireSession, readReceipt);
  app.post("/warehouse/receipts/:id/commit", requireSession, commit);
}
