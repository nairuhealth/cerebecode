import type { Request, Response } from "express";
import { taxOn } from "../billing.js";
import type { Config } from "../config.js";

export function quoteConfiguredRate(subtotalCents: number, taxRateBasisPoints: number): number {
  return subtotalCents + taxOn(subtotalCents, taxRateBasisPoints);
}

export function suppliedRate(config: Config) {
  return (req: Request, res: Response): void => {
    const subtotalCents = req.body?.subtotalCents;
    if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
      res.status(400).json({ error: "subtotalCents must be a non-negative integer" });
      return;
    }
    try {
      res.json({ totalCents: quoteConfiguredRate(subtotalCents, config.taxRateBasisPoints) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  };
}
