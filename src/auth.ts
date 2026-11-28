import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { createSession, getSession } from "./session.js";

export interface AuthedRequest extends Request {
  userId?: string;
}

const principals = new Map<string, string>();

function passwordsMatch(provided: string, expected: string): boolean {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function login(ttlSeconds: number) {
  return (req: Request, res: Response) => {
    const { userId, password } = req.body ?? {};
    if (typeof userId !== "string" || userId.length === 0) {
      res.status(400).json({ error: "userId is required" });
      return;
    }
    const known = principals.get(userId);
    if (known === undefined) {
      const issued = randomBytes(18).toString("base64url");
      principals.set(userId, issued);
      const session = createSession(userId, ttlSeconds);
      res.status(201).json({ token: session.token, expiresAt: session.expiresAt, password: issued });
      return;
    }
    if (typeof password !== "string" || !passwordsMatch(password, known)) {
      res.status(401).json({ error: "invalid credentials" });
      return;
    }
    const session = createSession(userId, ttlSeconds);
    res.status(201).json({ token: session.token, expiresAt: session.expiresAt });
  };
}

export function requireSession(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.header("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = token ? getSession(token) : undefined;
  if (!session) {
    res.status(401).json({ error: "a valid session is required" });
    return;
  }
  req.userId = session.userId;
  next();
}
