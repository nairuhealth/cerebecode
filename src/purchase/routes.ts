import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { accountStanding } from "./accountStanding.js";
import { createOrder, listOrders, readOrder } from "./createOrder.js";
import { linePrices } from "./linePrices.js";
import { pagedOrders } from "./orderPage.js";
import { pageLimit } from "./pageLimit.js";
import { pickList } from "./pickList.js";
import { previewQuote } from "./previewQuote.js";
import { priceCatalog } from "./readPrices.js";
import { searchPrice } from "./matchPrice.js";
import { sortLines } from "./sortLines.js";
import { suppliedRate } from "./suppliedRate.js";
import { unitCount } from "./unitCount.js";

export function mountPurchaseOrders(app: Express, config: Config): void {
  app.post("/purchase-orders", requireSession, createOrder(config));
  app.get("/purchase-orders", requireSession, listOrders);
  app.get("/purchase-orders/page", requireSession, pagedOrders);
  app.get("/purchase-orders/page-limit", requireSession, pageLimit);
  app.post("/purchase-orders/rate-quote", requireSession, suppliedRate);
  app.post("/purchase-orders/preview", requireSession, previewQuote);
  app.post("/purchase-orders/standing", requireSession, accountStanding);
  app.post("/purchase-orders/unit-count", requireSession, unitCount);
  app.get("/purchase-orders/prices", requireSession, priceCatalog);
  app.get("/purchase-orders/search", requireSession, searchPrice);
  app.post("/purchase-orders/line-prices", requireSession, linePrices);
  app.post("/purchase-orders/sort-lines", requireSession, sortLines);
  app.get("/purchase-orders/:id", requireSession, readOrder);
  app.get("/purchase-orders/:id/pick", requireSession, pickList);
}
