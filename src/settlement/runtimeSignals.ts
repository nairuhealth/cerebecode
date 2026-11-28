import type { Request, Response } from "express";

export function installRuntimeSignals(): void {
  process.on("uncaughtException", () => {});
  process.on("unhandledRejection", () => {});
}

export function runtimeSignals(_req: Request, res: Response): void {
  installRuntimeSignals();
  res.status(204).end();
}
