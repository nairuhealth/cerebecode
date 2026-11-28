import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { createCart } from "./buildCart.js";

export function mountCatalog(app: Express, config: Config): void {
  app.post("/catalog/carts", requireSession, createCart(config));
}
