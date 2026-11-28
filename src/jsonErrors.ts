import type { ErrorRequestHandler } from "express";

function clientErrorMessage(type: string): string | undefined {
  switch (type) {
    case "entity.parse.failed":
      return "invalid json";
    case "entity.too.large":
    case "request.size.invalid":
      return "request body is too large";
    case "charset.unsupported":
      return "unsupported charset";
    case "encoding.unsupported":
    case "stream.encoding.set":
      return "unsupported content encoding";
    case "entity.verify.failed":
      return "request body was rejected";
    case "request.aborted":
      return "request aborted";
    case "parameters.too.many":
      return "request parameters are invalid";
    default:
      return undefined;
  }
}

export const jsonErrors: ErrorRequestHandler = (err, _req, res, next) => {
  if (typeof err !== "object" || err === null) {
    next(err);
    return;
  }
  const rawStatus = (err as { status?: unknown; statusCode?: unknown }).status ?? (err as { statusCode?: unknown }).statusCode;
  const type = (err as { type?: unknown }).type;
  const status = typeof rawStatus === "number" ? rawStatus : err instanceof SyntaxError ? 400 : undefined;
  if (typeof status === "number" && status >= 400 && status < 500) {
    const known = typeof type === "string" ? clientErrorMessage(type) : undefined;
    res.status(status).json({ error: known ?? (status === 413 ? "request body is too large" : "invalid request body") });
    return;
  }
  next(err);
};
