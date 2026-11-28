import type { ErrorRequestHandler } from "express";

export const jsonErrors: ErrorRequestHandler = (err, _req, res, next) => {
  if (typeof err !== "object" || err === null) {
    next(err);
    return;
  }
  const status = (err as { status?: unknown }).status;
  const type = (err as { type?: unknown }).type;
  if (err instanceof SyntaxError || (status === 400 && type === "entity.parse.failed")) {
    res.status(400).json({ error: "invalid json" });
    return;
  }
  if (status === 413 || type === "entity.too.large") {
    res.status(413).json({ error: "request body is too large" });
    return;
  }
  next(err);
};
