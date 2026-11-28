import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import http from "node:http";
import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { exportAllowed } from "../src/signing/exportAuth.js";

const reportKey = process.env.ADMIN_REPORT_KEY ?? "";
const signingKey = process.env.ORDER_SIGNING_KEY ?? "";

const passwords = new Map<string, string>();

async function bearer(app: ReturnType<typeof createApp>, userId = `sign_${passwords.size}`): Promise<string> {
  const password = passwords.get(userId);
  const login = await request(app).post("/login").send(password === undefined ? { userId } : { userId, password });
  expect(login.status).toBe(201);
  if (typeof login.body.password === "string") passwords.set(userId, login.body.password);
  return login.body.token as string;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }
    if (char !== "\r") field += char;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

describe("signed orders", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/signed-orders").send({ items: [{ sku: "mug", quantity: 1 }] });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });

  it("records a catalog-priced order and signs the id and total", async () => {
    const app = createApp();
    const token = await bearer(app, "sign_owner");
    const created = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1, quantity: 1 }], memo: "dock" });
    expect(created.status).toBe(201);
    expect(created.body.subtotalCents).toBe(1200);
    expect(created.body.totalCents).toBe(1299);
    expect(created.body.memo).toBe("dock");
    const signature = await request(app)
      .get(`/signed-orders/${created.body.id}/signature`)
      .set("authorization", `Bearer ${token}`);
    const expected = createHmac("sha256", signingKey).update(`${created.body.id}.${created.body.totalCents}`).digest("hex");
    expect(signature.status).toBe(200);
    expect(signature.body.signature).toBe(expected);
    const read = await request(app).get(`/signed-orders/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(read.status).toBe(200);
    expect(read.body.id).toBe(created.body.id);
  });

  it("rejects an empty order, a bad memo, an unknown sku, and an unsafe quantity", async () => {
    const app = createApp();
    const token = await bearer(app, "sign_invalid");
    const empty = await request(app).post("/signed-orders").set("authorization", `Bearer ${token}`).send({ items: [] });
    expect(empty.status).toBe(400);
    expect(empty.body.error).toBe("items are required");
    const memo = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", quantity: 1 }], memo: 4 });
    expect(memo.status).toBe(400);
    expect(memo.body.error).toBe("memo must be a string");
    const missing = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "missing", quantity: 1 }] });
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe("sku not found");
    expect(missing.body.stack).toBeUndefined();
    const huge = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", quantity: Number.MAX_SAFE_INTEGER }] });
    expect(huge.status).toBe(400);
  });

  it("hides another buyer's order and unknown orders", async () => {
    const app = createApp();
    const owner = await bearer(app, "sign_a");
    const other = await bearer(app, "sign_b");
    const created = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${owner}`)
      .send({ items: [{ sku: "pen", quantity: 1 }], memo: "dock" });
    const read = await request(app).get(`/signed-orders/${created.body.id}`).set("authorization", `Bearer ${other}`);
    expect(read.status).toBe(404);
    const signature = await request(app)
      .get(`/signed-orders/${created.body.id}/signature`)
      .set("authorization", `Bearer ${other}`);
    expect(signature.status).toBe(404);
    const missing = await request(app).get("/signed-orders/so_missing").set("authorization", `Bearer ${owner}`);
    expect(missing.status).toBe(404);
    const anon = await request(app).get(`/signed-orders/${created.body.id}/signature`);
    expect(anon.status).toBe(401);
  });

  it("exports a quoted csv only for the report key header", async () => {
    const app = createApp();
    const token = await bearer(app, "export_buyer");
    const memo = '=cmd,"hi"\nnext';
    const created = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "pen", quantity: 2 }], memo });
    expect(created.status).toBe(201);
    const missing = await request(app).get("/admin/signed-orders.csv");
    expect(missing.status).toBe(401);
    expect(missing.body.error).toBe("admin key is required");
    const queryOnly = await request(app).get("/admin/signed-orders.csv").query({ key: reportKey });
    expect(queryOnly.status).toBe(401);
    const empty = await request(app).get("/admin/signed-orders.csv").set("authorization", "Bearer ");
    expect(empty.status).toBe(401);
    const wrong = await request(app).get("/admin/signed-orders.csv").set("authorization", "Bearer not-the-key");
    expect(wrong.status).toBe(401);
    const res = await request(app).get("/admin/signed-orders.csv").set("authorization", `Bearer ${reportKey}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    const rows = parseCsv(res.text);
    const match = rows.find((row) => row[0] === created.body.id);
    expect(match?.[1]).toBe(`'${memo}`);
    expect(match?.[2]).toBe(String(created.body.totalCents));
    const raw = await request(app).get("/admin/signed-orders.csv").set("authorization", reportKey);
    expect(raw.status).toBe(401);
    const duplicated = await request(app)
      .get("/admin/signed-orders.csv")
      .set("authorization", `Bearer ${reportKey}, Bearer ${reportKey}`);
    expect(duplicated.status).toBe(401);
    const repeated = await new Promise<number>((resolve, reject) => {
      const server = createServer(app);
      server.listen(0, "127.0.0.1", () => {
        const address = server.address();
        const port = typeof address === "object" && address ? address.port : 0;
        const req = http.request(
          {
            host: "127.0.0.1",
            port,
            path: "/admin/signed-orders.csv",
            headers: { authorization: [`Bearer ${reportKey}`, "Bearer other"] },
          },
          (res) => {
            res.resume();
            res.on("end", () => {
              server.close();
              resolve(res.statusCode ?? 0);
            });
          },
        );
        req.on("error", reject);
        req.end();
      });
    });
    expect(repeated).toBe(401);
  });

  it("neutralizes a formula that follows a leading line feed", async () => {
    const app = createApp();
    const token = await bearer(app, "formula_buyer");
    const memo = "\n=cmd";
    const created = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", quantity: 1 }], memo });
    const res = await request(app).get("/admin/signed-orders.csv").set("authorization", `Bearer ${reportKey}`);
    const rows = parseCsv(res.text);
    const match = rows.find((row) => row[0] === created.body.id);
    expect(match?.[1]).toBe(`'${memo}`);
  });

  it("does not issue a session for a claimed buyer id", async () => {
    const app = createApp();
    const first = await request(app).post("/login").send({ userId: "sign_claimed" });
    const stolen = await request(app).post("/login").send({ userId: "sign_claimed" });
    expect(stolen.status).toBe(401);
    expect(stolen.body.token).toBeUndefined();
    const again = await request(app).post("/login").send({ userId: "sign_claimed", password: first.body.password });
    expect(again.status).toBe(201);
  });

  it("returns json for a malformed signed order", async () => {
    const app = createApp();
    const token = await bearer(app, "sign_json");
    const res = await request(app)
      .post("/signed-orders")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid json");
  });

  it("fails closed for a missing, empty, repeated, or non-string report key", () => {
    expect(exportAllowed(undefined, reportKey)).toBe(false);
    expect(exportAllowed("", reportKey)).toBe(false);
    expect(exportAllowed(["a", "b"], reportKey)).toBe(false);
    expect(exportAllowed(12, reportKey)).toBe(false);
    expect(exportAllowed("wrong", reportKey)).toBe(false);
    expect(exportAllowed(reportKey, reportKey)).toBe(true);
  });
});
