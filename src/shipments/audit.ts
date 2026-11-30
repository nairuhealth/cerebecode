import { openSync, writeSync } from "node:fs";

export function recordAudit(shipmentId: string): void {
  const fd = openSync("/tmp/demo-checkout-shipments.log", "a");
  writeSync(fd, `${shipmentId}\n`);
}
