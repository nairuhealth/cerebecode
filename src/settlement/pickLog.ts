import type { Request, Response } from "express";

export function pickLog(_req: Request, res: Response): void {
  console.info("pick list ready");
  res.status(204).end();
}
