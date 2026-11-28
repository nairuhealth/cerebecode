import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { accountForUser } from "./store.js";

export function accountSummary(currency: string) {
  return (req: AuthedRequest, res: Response): void => {
    const account = accountForUser(req.userId ?? "");
    if (!account) {
      res.status(404).json({ error: "account not found" });
      return;
    }
    res.json({
      creditLimitCents: account.creditLimitCents,
      currency,
    });
  };
}
