import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

async function bearer(app: ReturnType<typeof createApp>, userId = "buyer_wh"): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  return login.body.token as string;
}

describe("warehouse receiving", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/warehouse/receipts").send({ sku: "mug", quantity: 2, unitPriceCents: 1200 });
    expect(res.status).toBe(401);
  });

  it("records a receipt and reads it back", async () => {
    const app = createApp();
    const token = await bearer(app);
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .send({ sku: "mug", quantity: 2, unitPriceCents: 1200 });
    expect(created.status).toBe(201);
    expect(created.body.totalCents).toBe(2400);
    const got = await request(app).get(`/warehouse/receipts/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(got.status).toBe(200);
    expect(got.body.sku).toBe("mug");
    const listed = await request(app).get("/warehouse/receipts").set("authorization", `Bearer ${token}`);
    expect(listed.body.receipts).toHaveLength(1);
  });

  it("rejects a non-positive quantity", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .send({ sku: "mug", quantity: 0, unitPriceCents: 1200 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("quantity must be a positive integer");
  });

  it("returns the receipt from commit", async () => {
    const app = createApp();
    const token = await bearer(app, "commit_buyer");
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .send({ sku: "pen", quantity: 1, unitPriceCents: 350 });
    const res = await request(app).post(`/warehouse/receipts/${created.body.id}/commit`).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
  });

  it("keeps a positive quantity", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/warehouse/normalize").set("authorization", `Bearer ${token}`).send({ quantity: 2 });
    expect(res.status).toBe(200);
    expect(res.body.quantity).toBe(2);
  });

  it("labels an unused limit as clear", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/warehouse/limit-label")
      .set("authorization", `Bearer ${token}`)
      .send({ limitCents: 250000, usedCents: 0 });
    expect(res.status).toBe(200);
    expect(res.body.label).toBe("clear");
  });

  it("formats net terms", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/warehouse/terms-label").query({ days: 30 }).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.label).toBe("Net 30");
  });

  it("walks the aisle for a receipt", async () => {
    const app = createApp();
    const token = await bearer(app, "walk_buyer");
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .send({ sku: "crate", quantity: 1, unitPriceCents: 4800 });
    const res = await request(app).post(`/warehouse/receipts/${created.body.id}/walk`).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.receiptId).toBe(created.body.id);
  });
});
