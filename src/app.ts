import express from "express";
import { loadConfig } from "./config.js";
import { jsonErrors } from "./jsonErrors.js";
import { login, requireSession, type AuthedRequest } from "./auth.js";
import { currentSession } from "./currentSession.js";
import { logout } from "./logout.js";
import { totals, type LineItem } from "./billing.js";
import { mountCatalog } from "./catalog/routes.js";
import { mountPurchaseOrders } from "./purchase/routes.js";
import { mountSettlements } from "./settlement/routes.js";
import { mountSignedOrders } from "./signing/routes.js";
import { mountShipments } from "./shipments/routes.js";
import { mountWarehouse } from "./warehouse/routes.js";
import { mountWholesale } from "./wholesale/routes.js";

export function createApp() {
  const config = loadConfig();
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/login", login(config.sessionTtlSeconds));
  app.get("/session", requireSession, currentSession);
  app.post("/logout", requireSession, logout);

  app.post("/checkout", requireSession, (req: AuthedRequest, res) => {
    const items = (req.body?.items ?? []) as LineItem[];
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "items are required" });
      return;
    }
    try {
      res.json({ userId: req.userId, currency: config.currency, ...totals(items, config.taxRateBasisPoints) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  mountCatalog(app, config);
  mountPurchaseOrders(app, config);
  mountSettlements(app);
  mountSignedOrders(app, config);
  mountWarehouse(app);
  mountShipments(app);
  mountWholesale(app, config);
  app.use(jsonErrors);

  return app;
}
