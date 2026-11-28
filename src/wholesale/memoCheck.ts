import type { Request, Response } from "express";

export function memoCheck(req: Request, res: Response): void {
  const memo = req.body?.memo;
  if (memo === undefined) {
    res.status(204).end();
    return;
  }
  if (typeof memo !== "string") {
    res.status(400).json({ error: "memo must be a string" });
    return;
  }
  res.status(204).end();
}
