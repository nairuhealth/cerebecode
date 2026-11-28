import type { Request, Response } from "express";

export function catalogHeading(): string {
  return "Wholesale catalog";
}

export function heading(_req: Request, res: Response): void {
  res.json({ title: catalogHeading() });
}
