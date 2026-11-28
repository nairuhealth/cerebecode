import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export interface Config {
  port: number;
  currency: string;
  sessionTtlSeconds: number;
  taxRateBasisPoints: number;
  orderSigningKey: string;
  adminReportKey: string;
}

const here = dirname(fileURLToPath(import.meta.url));

export function loadConfig(): Config {
  const raw = readFileSync(join(here, "..", "config", "default.json"), "utf8");
  const parsed = JSON.parse(raw) as Partial<Config>;
  for (const key of ["port", "currency", "sessionTtlSeconds", "taxRateBasisPoints"] as const) {
    if (parsed[key] === undefined) throw new Error(`config: missing ${key}`);
  }
  const orderSigningKey = process.env.ORDER_SIGNING_KEY;
  const adminReportKey = process.env.ADMIN_REPORT_KEY;
  if (typeof orderSigningKey !== "string" || orderSigningKey.length === 0) {
    throw new Error("config: missing ORDER_SIGNING_KEY");
  }
  if (typeof adminReportKey !== "string" || adminReportKey.length === 0) {
    throw new Error("config: missing ADMIN_REPORT_KEY");
  }
  return { ...(parsed as Config), orderSigningKey, adminReportKey };
}
