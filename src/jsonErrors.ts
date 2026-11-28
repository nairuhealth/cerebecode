import type { ErrorRequestHandler } from "express";

function clientErrorMessage(type: string): string | undefined {
  switch (type) {
    case "entity.parse.failed":
      return "invalid json";
    case "entity.too.large":
      return "request body is too large";
    case "request.size.invalid":
      return "content length does not match the body";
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

function isParserFailure(err: object, type: unknown): boolean {
  if (typeof type === "string" && clientErrorMessage(type) !== undefined) return true;
  if (err instanceof SyntaxError) return true;
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" && code.startsWith("Z_");
}

export const jsonErrors: ErrorRequestHandler = (err, _req, res, next) => {
  if (typeof err !== "object" || err === null || !isParserFailure(err, (err as { type?: unknown }).type)) {
    next(err);
    return;
  }
  const rawStatus = (err as { status?: unknown; statusCode?: unknown }).status ?? (err as { statusCode?: unknown }).statusCode;
  const type = (err as { type?: unknown }).type;
  const known = typeof type === "string" ? clientErrorMessage(type) : undefined;
  const status = typeof rawStatus === "number" ? rawStatus : 400;
  if (status < 400 || status >= 500) {
    next(err);
    return;
  }
  res.status(status).json({ error: known ?? "invalid request body" });
};
