import type { Express } from "express";
import { requireSession } from "../auth.js";
import { buyerContext } from "./buyerContext.js";
import { buyerNotice } from "./buyerNotice.js";
import { captureSettlement } from "./ledgerAck.js";
import { openSettlement, readSettlement } from "./openSettlement.js";
import { reserve } from "./reserveCredit.js";

export function mountSettlements(app: Express): void {
  app.post("/settlements", requireSession, openSettlement);
  app.post("/settlements/context", requireSession, buyerContext);
  app.get("/settlements/:id", requireSession, readSettlement);
  app.post("/settlements/:id/capture", requireSession, captureSettlement);
  app.post("/settlements/:id/reserve", requireSession, reserve);
  app.post("/settlements/:id/notify", requireSession, buyerNotice);
}
