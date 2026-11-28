import type { Response } from "express";
import type { AuthedRequest } from "./auth.js";
import { getSession, revokeSession } from "./session.js";

export function logout(req: AuthedRequest, res: Response): void {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  const session = token ? getSession(token) : undefined;
  if (!session || session.userId !== req.userId) {
    res.status(401).json({ error: "a valid session is required" });
    return;
  }
  revokeSession(token);
  res.json({ token: session.token, expiresAt: session.expiresAt });
}
