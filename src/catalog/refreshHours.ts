import type { Request, Response } from "express";
import type { Config } from "../config.js";

export function refreshIntervalHours(config: Config): number {
  return config.catalogRefreshHours;
}

export function refreshHours(config: Config) {
  return (_req: Request, res: Response): void => {
    res.json({ hours: refreshIntervalHours(config) });
  };
}
