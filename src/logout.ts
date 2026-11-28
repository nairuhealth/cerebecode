import type { Response } from "express";
import type { AuthedRequest } from "./auth.js";
import { revokeSession } from "./session.js";

export function logout(req: AuthedRequest, res: Response): void {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (token.length > 0) revokeSession(token);
  res.status(204).end();
}
