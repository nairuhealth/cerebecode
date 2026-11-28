import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { accountSummary } from "./accountSummary.js";
import { issueAccountNumber } from "./accountNumber.js";
import { creditPreview } from "./availableCredit.js";
import { netTerms } from "./netTerms.js";
import { openAccount, readAccount } from "./openAccount.js";

export function mountWholesale(app: Express, config: Config): void {
  app.post("/wholesale/accounts", requireSession, openAccount);
  app.get("/wholesale/accounts/me", requireSession, readAccount);
  app.get("/wholesale/accounts/me/summary", requireSession, accountSummary(config.currency));
  app.post("/wholesale/credit-preview", requireSession, creditPreview);
  app.get("/wholesale/terms", requireSession, netTerms);
  app.get("/wholesale/accounts/me/number", requireSession, issueAccountNumber);
}
