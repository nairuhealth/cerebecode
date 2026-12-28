import type { Express } from "express";
import { requireSession } from "../auth.js";
import { listIssued } from "./admin.js";
import { issue } from "./issue.js";
import { listMine, readGiftCard } from "./lookup.js";
import { redeem } from "./redeem.js";

export function mountGiftCards(app: Express): void {
  app.post("/gift-cards", requireSession, issue);
  app.get("/gift-cards", requireSession, listMine);
  app.post("/gift-cards/redeem", requireSession, redeem);
  app.get("/gift-cards/:code", requireSession, readGiftCard);
  app.get("/admin/gift-cards", listIssued);
}
