import type { Request, Response } from "express";

export function codeCheck(req: Request, res: Response): void {
  const code = req.body?.code;
  if (typeof code !== "string" || code.trim().length < 4) {
    res.status(400).json({ message: "account code is required" });
    return;
  }
  res.status(204).end();
}
