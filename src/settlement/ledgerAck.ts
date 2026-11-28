import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { captureCredit } from "./reserveCredit.js";
import { getSettlement } from "./store.js";

export async function captureSettlement(req: AuthedRequest, res: Response): Promise<void> {
  const settlement = getSettlement(req.params.id ?? "");
  if (!settlement || settlement.userId !== req.userId) {
    res.status(404).json({ error: "settlement not found" });
    return;
  }
  if (settlement.captured) {
    res.json({ id: settlement.id, captured: true });
    return;
  }
  try {
    await captureCredit(settlement.id, settlement.userId);
    res.json({ id: settlement.id, captured: true });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
}
