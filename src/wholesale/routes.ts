import type { Express } from "express";
import { requireSession } from "../auth.js";
import type { Config } from "../config.js";
import { accountSummary } from "./accountSummary.js";
import { issueAccountNumber } from "./accountNumber.js";
import { creditPreview } from "./availableCredit.js";
import { codeCheck } from "./codeCheck.js";
import { memoCheck } from "./memoCheck.js";
import { netTerms } from "./netTerms.js";
import { openAccount, readAccount } from "./openAccount.js";
import { priceBook } from "./priceBook.js";
import { quoteCents } from "./quotedCents.js";
import { volumeDiscount } from "./volumeDiscount.js";

export function mountWholesale(app: Express, config: Config): void {
  app.post("/wholesale/accounts", requireSession, openAccount);
  app.get("/wholesale/accounts/me", requireSession, readAccount);
  app.get("/wholesale/accounts/me/summary", requireSession, accountSummary(config.currency));
  app.post("/wholesale/credit-preview", requireSession, creditPreview);
  app.get("/wholesale/terms", requireSession, netTerms);
  app.get("/wholesale/accounts/me/number", requireSession, issueAccountNumber);
  app.post("/wholesale/discount", requireSession, volumeDiscount);
  app.get("/wholesale/price-book/:sku", requireSession, priceBook);
  app.post("/wholesale/memo-check", requireSession, memoCheck);
  app.post("/wholesale/code-check", requireSession, codeCheck);
  app.post("/wholesale/quote-cents", requireSession, quoteCents);
}
