import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { committedReceipts } from "../src/warehouse/commitReceipt.js";

const passwords = new Map<string, string>();

async function bearer(app: ReturnType<typeof createApp>, userId = `wh_${passwords.size}`): Promise<string> {
  const password = passwords.get(userId);
  const login = await request(app).post("/login").send(password === undefined ? { userId } : { userId, password });
  expect(login.status).toBe(201);
  if (typeof login.body.password === "string") passwords.set(userId, login.body.password);
  return login.body.token as string;
}

describe("warehouse receiving", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/warehouse/receipts").send({ sku: "mug", quantity: 2, unitPriceCents: 1200 });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });

  it("does not issue a session for a claimed buyer id", async () => {
    const app = createApp();
    const first = await request(app).post("/login").send({ userId: "wh_claimed" });
    const stolen = await request(app).post("/login").send({ userId: "wh_claimed" });
    expect(stolen.status).toBe(401);
    expect(stolen.body.token).toBeUndefined();
    const again = await request(app).post("/login").send({ userId: "wh_claimed", password: first.body.password });
    expect(again.status).toBe(201);
  });

  it("records a receipt and reads it back", async () => {
    const app = createApp();
    const token = await bearer(app, "wh_owner");
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .send({ sku: "mug", quantity: 2, unitPriceCents: 1200 });
    expect(created.status).toBe(201);
    expect(created.body.totalCents).toBe(2400);
    const got = await request(app).get(`/warehouse/receipts/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(got.body.sku).toBe("mug");
    const listed = await request(app).get("/warehouse/receipts").set("authorization", `Bearer ${token}`);
    expect(listed.body.receipts).toHaveLength(1);
  });

  it("commits once and keeps the original received time", async () => {
    const app = createApp();
    const token = await bearer(app, "wh_commit");
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .send({ sku: "pen", quantity: 1, unitPriceCents: 350 });
    const first = await request(app).post(`/warehouse/receipts/${created.body.id}/commit`).set("authorization", `Bearer ${token}`);
    expect(first.status).toBe(200);
    expect(first.body.committed).toBe(true);
    expect(first.body.receivedAt).toBe(created.body.receivedAt);
    expect(typeof first.body.committedAt).toBe("number");
    const count = committedReceipts().length;
    const second = await request(app).post(`/warehouse/receipts/${created.body.id}/commit`).set("authorization", `Bearer ${token}`);
    expect(second.body.receivedAt).toBe(created.body.receivedAt);
    expect(second.body.committedAt).toBe(first.body.committedAt);
    expect(committedReceipts().length).toBe(count);
  });

  it("rejects invalid receipt input and hides another buyer's receipts", async () => {
    const app = createApp();
    const owner = await bearer(app, "wh_a");
    const other = await bearer(app, "wh_b");
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${owner}`)
      .send({ sku: "mug", quantity: 2, unitPriceCents: 1200 });
    const missingSku = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${owner}`)
      .send({ quantity: 1, unitPriceCents: 100 });
    expect(missingSku.status).toBe(400);
    const badPrice = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${owner}`)
      .send({ sku: "mug", quantity: 1, unitPriceCents: -1 });
    expect(badPrice.status).toBe(400);
    const overflow = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${owner}`)
      .send({ sku: "mug", quantity: Number.MAX_SAFE_INTEGER, unitPriceCents: 2 });
    expect(overflow.status).toBe(400);
    const hidden = await request(app).get(`/warehouse/receipts/${created.body.id}`).set("authorization", `Bearer ${other}`);
    expect(hidden.status).toBe(404);
    const listed = await request(app).get("/warehouse/receipts").set("authorization", `Bearer ${other}`);
    expect(listed.body.receipts).toEqual([]);
    const anon = await request(app).get("/warehouse/receipts");
    expect(anon.status).toBe(401);
  });

  it("returns json for malformed and oversized receipt bodies", async () => {
    const app = createApp();
    const token = await bearer(app, "wh_json");
    const malformed = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(malformed.status).toBe(400);
    expect(malformed.body.error).toBe("invalid json");
    const oversized = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send(`{"sku":"${"m".repeat(200_000)}"}`);
    expect(oversized.status).toBe(413);
    expect(oversized.body.error).toBe("request body is too large");
  });
});
