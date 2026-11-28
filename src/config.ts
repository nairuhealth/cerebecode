import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export interface Config {
  port: number;
  currency: string;
  sessionTtlSeconds: number;
  taxRateBasisPoints: number;
  catalogRefreshHours: number;
}

const here = dirname(fileURLToPath(import.meta.url));

export function loadConfig(): Config {
  const raw = readFileSync(join(here, "..", "config", "default.json"), "utf8");
  const parsed = JSON.parse(raw) as Partial<Config>;
  for (const key of ["port", "currency", "sessionTtlSeconds", "taxRateBasisPoints", "catalogRefreshHours"] as const) {
    if (parsed[key] === undefined) throw new Error(`config: missing ${key}`);
  }
  const hours = parsed.catalogRefreshHours;
  if (typeof hours !== "number" || !Number.isSafeInteger(hours) || hours < 0) {
    throw new Error("config: catalogRefreshHours must be a non-negative integer");
  }
  return parsed as Config;
}
