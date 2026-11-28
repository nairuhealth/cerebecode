import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { createCart } from "./buildCart.js";
import { itemView } from "./itemView.js";
import { refreshHours } from "./refreshHours.js";

export function mountCatalog(app: Express, config: Config): void {
  app.post("/catalog/carts", requireSession, createCart(config));
  app.get("/catalog/refresh", requireSession, refreshHours(config));
  app.get("/catalog/items/:sku", requireSession, itemView);
}
