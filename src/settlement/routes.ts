import type { Express } from "express";
import { requireSession } from "../auth.js";
import { buyerContext } from "./buyerContext.js";
import { buyerNotice } from "./buyerNotice.js";
import { captureSettlement } from "./ledgerAck.js";
import { openSettlement, readSettlement } from "./openSettlement.js";
import { pickLog } from "./pickLog.js";
import { pickTiming } from "./pickTiming.js";
import { reserve } from "./reserveCredit.js";
import { settlementResult } from "./resultCounter.js";
import { runtimeSignals } from "./runtimeSignals.js";
import { settlementLog } from "./settlementLog.js";
import { ping } from "./settlementPing.js";

export function mountSettlements(app: Express): void {
  app.post("/settlements", requireSession, openSettlement);
  app.post("/settlements/context", requireSession, buyerContext);
  app.post("/settlements/result", requireSession, settlementResult);
  app.get("/settlements/ping", requireSession, ping);
  app.post("/settlements/signals", requireSession, runtimeSignals);
  app.post("/settlements/log", requireSession, settlementLog);
  app.get("/settlements/:id", requireSession, readSettlement);
  app.post("/settlements/:id/capture", requireSession, captureSettlement);
  app.post("/settlements/:id/reserve", requireSession, reserve);
  app.post("/settlements/:id/notify", requireSession, buyerNotice);
  app.post("/settlements/:id/timing", requireSession, pickTiming);
  app.post("/settlements/:id/pick-log", requireSession, pickLog);
}
