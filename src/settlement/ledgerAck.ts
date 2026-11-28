import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { getSettlement } from "./store.js";

export async function captureSettlement(req: AuthedRequest, res: Response): Promise<void> {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  settlement.captured = true;
  res.json({ id: settlement.id, captured: true });
}
