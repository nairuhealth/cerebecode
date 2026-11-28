import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { clampPageSize } from "./pageLimit.js";
import { listOrdersFor } from "./store.js";

export function orderPage<T>(rows: T[], page: number, pageSize: number): T[] {
  const size = clampPageSize(pageSize);
  const start = page * size;
  return rows.slice(start, start + size);
}

export function pagedOrders(req: AuthedRequest, res: Response): void {
  const page = Number(req.query.page ?? 0);
  const pageSize = Number(req.query.pageSize ?? 20);
  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(pageSize) || pageSize < 0) {
    res.status(400).json({ error: "page and pageSize must be non-negative integers" });
    return;
  }
  const size = clampPageSize(pageSize);
  const rows = listOrdersFor(req.userId ?? "");
  res.json({ orders: orderPage(rows, page, size), page, pageSize: size });
}
