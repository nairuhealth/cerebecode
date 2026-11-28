import type { SignedOrder } from "./store.js";

function csvField(value: string): string {
  const neutralized = /^[\s\u0000-\u001F]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function toSignedOrderCsv(orders: SignedOrder[]): string {
  const lines = [[csvField("id"), csvField("memo"), csvField("totalCents")].join(",")];
  for (const order of orders) {
    lines.push([csvField(order.id), csvField(order.memo), csvField(String(order.totalCents))].join(","));
  }
  return `${lines.join("\n")}\n`;
}
