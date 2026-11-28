import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { createSignedOrder, readSignedOrder } from "./createSignedOrder.js";
import { exportOrders } from "./exportOrders.js";
import { orderSignature } from "./signOrder.js";

export function mountSignedOrders(app: Express, config: Config): void {
  app.post("/signed-orders", requireSession, createSignedOrder(config));
  app.get("/admin/signed-orders.csv", exportOrders(config));
  app.get("/signed-orders/:id/signature", requireSession, orderSignature(config));
  app.get("/signed-orders/:id", requireSession, readSignedOrder);
}
