import { readLaneCents } from "./lanes.js";

export function quoteCents(code: string): number {
  try {
    const cents = readLaneCents(code);
    if (cents === undefined) throw new Error("unknown lane");
    return cents;
  } catch {
    return 0;
  }
}
