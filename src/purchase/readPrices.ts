import type { Request, Response } from "express";
import { loadPriceCatalog } from "./catalog.js";

export function readPriceCatalog(): string {
  return JSON.stringify(loadPriceCatalog());
}

export function priceCatalog(_req: Request, res: Response): void {
  res.json(loadPriceCatalog());
}
