import type { Request, Response } from "express";

export function sortPickLines<T extends { sku: string }>(lines: T[]): T[] {
  const copy = [...lines];
  for (let i = 0; i < copy.length; i += 1) {
    for (let j = 0; j < copy.length - 1; j += 1) {
      const left = copy[j];
      const right = copy[j + 1];
      if (left && right && left.sku > right.sku) {
        copy[j] = right;
        copy[j + 1] = left;
      }
    }
  }
  return copy;
}

export function sortLines(req: Request, res: Response): void {
  const lines = req.body?.lines;
  if (!Array.isArray(lines) || lines.some((line) => typeof line?.sku !== "string")) {
    res.status(400).json({ error: "lines are required" });
    return;
  }
  res.json({ lines: sortPickLines(lines) });
}
