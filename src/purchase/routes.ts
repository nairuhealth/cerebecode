import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { createOrder, listOrders, readOrder } from "./createOrder.js";
import { pagedOrders } from "./orderPage.js";
import { pickList } from "./pickList.js";
import { priceCatalog } from "./readPrices.js";

export function mountPurchaseOrders(app: Express, config: Config): void {
  app.post("/purchase-orders", requireSession, createOrder(config));
  app.get("/purchase-orders", requireSession, listOrders);
  app.get("/purchase-orders/page", requireSession, pagedOrders);
  app.get("/purchase-orders/prices", requireSession, priceCatalog);
  app.get("/purchase-orders/:id", requireSession, readOrder);
  app.get("/purchase-orders/:id/pick", requireSession, pickList);
}
