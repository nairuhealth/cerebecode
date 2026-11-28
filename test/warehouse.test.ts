import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { committedReceipts } from "../src/warehouse/commitReceipt.js";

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
    const before = committedReceipts().length;
    const res = await request(app).post(`/warehouse/receipts/${created.body.id}/commit`).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
    expect(res.body.committed).toBe(true);
    expect(committedReceipts().length).toBe(before + 1);
    const again = await request(app).get(`/warehouse/receipts/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(again.body.committed).toBe(true);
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

  it("rejects invalid receipt input and hides another buyer's receipts", async () => {
    const app = createApp();
    const owner = await bearer(app, "owner_wh");
    const other = await bearer(app, "other_wh");
    const created = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${owner}`)
      .send({ sku: "mug", quantity: 2, unitPriceCents: 1200 });
    expect(created.status).toBe(201);
    const missingSku = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${owner}`)
      .send({ quantity: 1, unitPriceCents: 100 });
    expect(missingSku.status).toBe(400);
    expect(missingSku.body.error).toBe("sku is required");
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
    expect(overflow.body.error).toBe("totalCents is out of range");
    const hidden = await request(app).get(`/warehouse/receipts/${created.body.id}`).set("authorization", `Bearer ${other}`);
    expect(hidden.status).toBe(404);
    const listed = await request(app).get("/warehouse/receipts").set("authorization", `Bearer ${other}`);
    expect(listed.status).toBe(200);
    expect(listed.body.receipts).toEqual([]);
    const unknown = await request(app).get("/warehouse/receipts/wr_missing").set("authorization", `Bearer ${owner}`);
    expect(unknown.status).toBe(404);
    const commitMissing = await request(app).post("/warehouse/receipts/wr_missing/commit").set("authorization", `Bearer ${owner}`);
    expect(commitMissing.status).toBe(404);
    const anon = await request(app).get("/warehouse/receipts");
    expect(anon.status).toBe(401);
  });

  it("rejects invalid normalize, limit, and terms input", async () => {
    const app = createApp();
    const token = await bearer(app, "label_buyer");
    for (const quantity of [0, -1, 1.5]) {
      const res = await request(app).post("/warehouse/normalize").set("authorization", `Bearer ${token}`).send({ quantity });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("quantity must be a positive integer");
    }
    const missing = await request(app).post("/warehouse/normalize").set("authorization", `Bearer ${token}`).send({});
    expect(missing.status).toBe(400);
    expect(missing.body.error).toBe("quantity must be a number");
    const over = await request(app)
      .post("/warehouse/limit-label")
      .set("authorization", `Bearer ${token}`)
      .send({ limitCents: 100, usedCents: 101 });
    expect(over.status).toBe(200);
    expect(over.body.label).toBe("over-limit");
    const badLimit = await request(app)
      .post("/warehouse/limit-label")
      .set("authorization", `Bearer ${token}`)
      .send({ limitCents: 1.5, usedCents: 0 });
    expect(badLimit.status).toBe(400);
    const terms = await request(app).get("/warehouse/terms-label").query({ days: 0 }).set("authorization", `Bearer ${token}`);
    expect(terms.status).toBe(400);
    expect(terms.body.error).toBe("days must be a positive integer");
    const walk = await request(app).post("/warehouse/receipts/wr_missing/walk").set("authorization", `Bearer ${token}`);
    expect(walk.status).toBe(404);
  });

  it("returns json for a malformed receipt body", async () => {
    const app = createApp();
    const token = await bearer(app, "json_buyer");
    const res = await request(app)
      .post("/warehouse/receipts")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body.error).toBe("invalid json");
  });
});
