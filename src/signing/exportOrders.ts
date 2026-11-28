import type { Request, Response } from "express";
import type { Config } from "../config.js";
import { exportAllowed } from "./exportAuth.js";
import { toSignedOrderCsv } from "./orderCsv.js";
import { listSignedOrders } from "./store.js";

export function authorizationValues(rawHeaders: string[]): string[] {
  const values: string[] = [];
  for (let i = 0; i < rawHeaders.length; i += 2) {
    if (rawHeaders[i]?.toLowerCase() === "authorization") values.push(rawHeaders[i + 1] ?? "");
  }
  return values;
}

export function singleBearer(rawHeaders: string[]): string | undefined {
  const values = authorizationValues(rawHeaders);
  if (values.length !== 1) return undefined;
  const match = /^Bearer (\S+)$/.exec(values[0] ?? "");
  return match?.[1];
}

export function exportOrders(config: Config) {
  return (req: Request, res: Response): void => {
    const provided = singleBearer(req.rawHeaders);
    if (provided === undefined || !exportAllowed(provided, config.adminReportKey)) {
      res.status(401).json({ error: "admin key is required" });
      return;
    }
    res.type("text/csv").send(toSignedOrderCsv(listSignedOrders()));
  };
}
