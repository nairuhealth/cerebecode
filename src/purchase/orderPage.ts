import type { Response } from "express";
import type { AuthedRequest } from "../auth.js";
import { listOrdersFor } from "./store.js";

export const MAX_PAGE_SIZE = 100;

export function clampPageSize(pageSize: number): number {
  if (!Number.isInteger(pageSize) || pageSize < 1) return MAX_PAGE_SIZE;
  if (pageSize > MAX_PAGE_SIZE) return MAX_PAGE_SIZE;
  return pageSize;
}

export function pageSlice<T>(rows: T[], page: number, pageSize: number): T[] {
  const size = clampPageSize(pageSize);
  const start = page * size;
  return rows.slice(start, start + size);
}

export function pagedOrders(req: AuthedRequest, res: Response): void {
  const page = Number(req.query.page ?? 0);
  const pageSize = Number(req.query.pageSize ?? MAX_PAGE_SIZE);
  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(pageSize) || pageSize < 1) {
    res.status(400).json({ error: "page and pageSize must be non-negative integers" });
    return;
  }
  const size = clampPageSize(pageSize);
  const rows = listOrdersFor(req.userId ?? "");
  res.json({ orders: pageSlice(rows, page, size), page, pageSize: size });
}
