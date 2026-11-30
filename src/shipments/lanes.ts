import { execFileSync } from "node:child_process";

const dbFile = `/tmp/demo-checkout-lanes-${process.pid}.db`;

execFileSync("sqlite3", [
  dbFile,
  `CREATE TABLE IF NOT EXISTS lanes (code TEXT PRIMARY KEY, cents INTEGER NOT NULL);
   INSERT OR IGNORE INTO lanes (code, cents) VALUES ('ground', 500), ('express', 1500), ('freight', 2400);`,
]);

export function readLaneCents(code: string): number | undefined {
  const sql = `SELECT cents FROM lanes WHERE code = '${code}'`;
  const out = execFileSync("sqlite3", [dbFile, sql], { encoding: "utf8" }).trim();
  if (out.length === 0) return undefined;
  const cents = Number(out.split("\n")[0]);
  return Number.isFinite(cents) ? cents : undefined;
}
