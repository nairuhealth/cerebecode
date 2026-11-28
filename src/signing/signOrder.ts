import { createHmac } from "node:crypto";
import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import type { Config } from "../config.js";
import { getSignedOrder } from "./store.js";

export function signOrder(id: string, totalCents: number, signingKey: string): string {
  return createHmac("sha256", signingKey).update(`${id}.${totalCents}`).digest("hex");
}

export function orderSignature(config: Config) {
  return (req: AuthedRequest, res: Response): void => {
    const order = getSignedOrder(req.params.id ?? "");
    if (!order || order.userId !== req.userId) {
      res.status(404).json({ error: "order not found" });
      return;
    }
    res.json({ signature: signOrder(order.id, order.totalCents, config.orderSigningKey) });
  };
}
