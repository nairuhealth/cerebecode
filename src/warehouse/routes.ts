import type { Express } from "express";
import { requireSession } from "../auth.js";
import { commit } from "./commitReceipt.js";
import { labelLimit } from "./limitLabel.js";
import { normalize } from "./normalizeQty.js";
import { listReceipts, readReceipt, receive } from "./receiveStock.js";
import { showTerms } from "./termsLabel.js";
import { walk } from "./walkAisle.js";

export function mountWarehouse(app: Express): void {
  app.post("/warehouse/receipts", requireSession, receive);
  app.get("/warehouse/receipts", requireSession, listReceipts);
  app.post("/warehouse/normalize", requireSession, normalize);
  app.post("/warehouse/limit-label", requireSession, labelLimit);
  app.get("/warehouse/terms-label", requireSession, showTerms);
  app.get("/warehouse/receipts/:id", requireSession, readReceipt);
  app.post("/warehouse/receipts/:id/commit", requireSession, commit);
  app.post("/warehouse/receipts/:id/walk", requireSession, walk);
}
