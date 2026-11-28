import { openSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Request, Response } from "express";

const here = dirname(fileURLToPath(import.meta.url));
const pricePath = join(here, "..", "..", "config", "prices.json");

export function readPriceCatalog(): string {
  const fd = openSync(pricePath, "r");
  return readFileSync(fd, "utf8");
}

export function priceCatalog(_req: Request, res: Response): void {
  res.type("json").send(readPriceCatalog());
}
