import { randomBytes } from "node:crypto";
import type { LineItem, Totals } from "../billing.js";

export interface CatalogCart extends Totals {
  id: string;
  userId: string;
  items: LineItem[];
}

const carts = new Map<string, CatalogCart>();

export function saveCart(cart: CatalogCart): void {
  carts.set(cart.id, cart);
}

export function createCartId(): string {
  return `cart_${randomBytes(6).toString("hex")}`;
}
