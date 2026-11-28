import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { sessions } from "../session.js";

export function mirrorAccountStanding(userId: string, standing: string): number {
  let updated = 0;
  for (const session of sessions.values()) {
    if (session.userId === userId) {
      Object.assign(session, { standing });
      updated += 1;
    }
  }
  return updated;
}

export function accountStanding(req: AuthedRequest, res: Response): void {
  const standing = req.body?.standing;
  if (standing !== "open" && standing !== "hold") {
    res.status(400).json({ error: "standing must be open or hold" });
    return;
  }
  const updated = mirrorAccountStanding(req.userId ?? "", standing);
  res.json({ standing, sessions: updated });
}
