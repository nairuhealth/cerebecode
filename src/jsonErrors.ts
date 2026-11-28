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
  const status = (err as { status?: unknown }).status;
  const type = (err as { type?: unknown }).type;
  if (typeof type === "string" && typeof status === "number" && status >= 400 && status < 500) {
    const message = clientErrorMessage(type);
    if (message !== undefined) {
      res.status(status).json({ error: message });
      return;
    }
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: "invalid json" });
    return;
  }
  if (status === 413) {
    res.status(413).json({ error: "request body is too large" });
    return;
  }
  next(err);
};
