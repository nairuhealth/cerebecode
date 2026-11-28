import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

async function bearer(app: ReturnType<typeof createApp>, userId = "buyer_po"): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  return login.body.token as string;
}

describe("purchase orders", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/purchase-orders").send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 1 }] });
    expect(res.status).toBe(401);
  });

  it("prices a purchase order and returns the pick list", async () => {
    const app = createApp();
    const token = await bearer(app);
    const created = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 1 }] });
    expect(created.status).toBe(201);
    expect(created.body.totalCents).toBe(1299);
    expect(created.body.currency).toBe("USD");
    const got = await request(app).get(`/purchase-orders/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(got.status).toBe(200);
    expect(got.body.subtotalCents).toBe(1200);
    const pick = await request(app).get(`/purchase-orders/${created.body.id}/pick`).set("authorization", `Bearer ${token}`);
    expect(pick.status).toBe(200);
    expect(pick.body.lines).toEqual([{ sku: "mug", quantity: 1 }]);
  });

  it("rejects an empty purchase order", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/purchase-orders").set("authorization", `Bearer ${token}`).send({ items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("items are required");
  });

  it("rejects a non-positive quantity", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 0 }] });
    expect(res.status).toBe(400);
  });

  it("hides another buyer's order", async () => {
    const app = createApp();
    const owner = await bearer(app, "owner_po");
    const other = await bearer(app, "other_po");
    const created = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${owner}`)
      .send({ items: [{ sku: "pen", unitPriceCents: 350, quantity: 1 }] });
    const res = await request(app).get(`/purchase-orders/${created.body.id}`).set("authorization", `Bearer ${other}`);
    expect(res.status).toBe(404);
  });

  it("quotes the configured tax rate", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/purchase-orders/rate-quote")
      .set("authorization", `Bearer ${token}`)
      .send({ subtotalCents: 2400, taxRateBasisPoints: 0 });
    expect(res.status).toBe(200);
    expect(res.body.totalCents).toBe(2598);
  });

  it("previews a valid basket with the same rounding as an order", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/purchase-orders/preview")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ unitPriceCents: 2750, quantity: 1 }], taxRateBasisPoints: 0 });
    expect(res.status).toBe(200);
    expect(res.body.totalCents).toBe(2977);
  });

  it("counts units on a pick", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/purchase-orders/unit-count")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ quantity: 2 }, { quantity: 1 }] });
    expect(res.status).toBe(200);
    expect(res.body.units).toBe(3);
  });

  it("applies a small page size", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/purchase-orders/page-limit").query({ pageSize: 10 }).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.applied).toBe(10);
    expect(res.body.maxPageSize).toBe(100);
  });

  it("returns the price catalog", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/purchase-orders/prices").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { sku: "mug", unitPriceCents: 1200 },
      { sku: "pen", unitPriceCents: 350 },
      { sku: "crate", unitPriceCents: 4800 },
    ]);
  });

  it("pages the buyer's orders", async () => {
    const app = createApp();
    const token = await bearer(app, "page_buyer");
    await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 1 }] });
    const res = await request(app).get("/purchase-orders/page").query({ page: 0, pageSize: 20 }).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.orders).toHaveLength(1);
  });

  it("searches the price catalog", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/purchase-orders/search").query({ sku: "pen" }).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.unitPriceCents).toBe(350);
  });

  it("prices a list of skus", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/purchase-orders/line-prices")
      .set("authorization", `Bearer ${token}`)
      .send({ skus: ["mug", "pen"] });
    expect(res.status).toBe(200);
    expect(res.body.unitPriceCents).toEqual([1200, 350]);
  });

  it("sorts pick lines by sku", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/purchase-orders/sort-lines")
      .set("authorization", `Bearer ${token}`)
      .send({ lines: [{ sku: "pen" }, { sku: "mug" }] });
    expect(res.status).toBe(200);
    expect(res.body.lines.map((line: { sku: string }) => line.sku)).toEqual(["mug", "pen"]);
  });

  it("prices from the catalog and hides another buyer's pick list", async () => {
    const app = createApp();
    const owner = await bearer(app, "catalog_owner");
    const other = await bearer(app, "catalog_other");
    const created = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${owner}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1, quantity: 1 }] });
    expect(created.status).toBe(201);
    expect(created.body.subtotalCents).toBe(1200);
    const unknown = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${owner}`)
      .send({ items: [{ sku: "missing", unitPriceCents: 100, quantity: 1 }] });
    expect(unknown.status).toBe(400);
    expect(unknown.body.error).toContain("sku not found");
    const pick = await request(app).get(`/purchase-orders/${created.body.id}/pick`).set("authorization", `Bearer ${other}`);
    expect(pick.status).toBe(404);
    expect(pick.body.error).toBe("purchase order not found");
    const listed = await request(app).get("/purchase-orders").set("authorization", `Bearer ${owner}`);
    expect(listed.status).toBe(200);
    expect(listed.body.orders).toHaveLength(1);
  });

  it("rejects malformed quotes, counts, pages, and missing prices", async () => {
    const app = createApp();
    const token = await bearer(app, "validation_buyer");
    const preview = await request(app)
      .post("/purchase-orders/preview")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [null] });
    expect(preview.status).toBe(400);
    expect(preview.body.error).toBeTypeOf("string");
    const emptyPreview = await request(app).post("/purchase-orders/preview").set("authorization", `Bearer ${token}`).send({ items: [] });
    expect(emptyPreview.status).toBe(400);
    const badRate = await request(app)
      .post("/purchase-orders/rate-quote")
      .set("authorization", `Bearer ${token}`)
      .send({ subtotalCents: -1 });
    expect(badRate.status).toBe(400);
    const units = await request(app)
      .post("/purchase-orders/unit-count")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ quantity: 0 }] });
    expect(units.status).toBe(400);
    const notArray = await request(app).post("/purchase-orders/unit-count").set("authorization", `Bearer ${token}`).send({ items: "nope" });
    expect(notArray.status).toBe(400);
    const page = await request(app).get("/purchase-orders/page").query({ page: -1, pageSize: 10 }).set("authorization", `Bearer ${token}`);
    expect(page.status).toBe(400);
    const huge = await request(app).get("/purchase-orders/page").query({ page: 0, pageSize: 100_000 }).set("authorization", `Bearer ${token}`);
    expect(huge.status).toBe(200);
    expect(huge.body.pageSize).toBe(100);
    const search = await request(app).get("/purchase-orders/search").set("authorization", `Bearer ${token}`);
    expect(search.status).toBe(400);
    const missing = await request(app).get("/purchase-orders/search").query({ sku: "nope" }).set("authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);
    const lines = await request(app)
      .post("/purchase-orders/line-prices")
      .set("authorization", `Bearer ${token}`)
      .send({ skus: ["mug", "missing"] });
    expect(lines.status).toBe(400);
    expect(lines.body.unitPriceCents).toBeUndefined();
    const sort = await request(app).post("/purchase-orders/sort-lines").set("authorization", `Bearer ${token}`).send({ lines: [{ sku: 1 }] });
    expect(sort.status).toBe(400);
    const items = await request(app).post("/purchase-orders").set("authorization", `Bearer ${token}`).send({ items: "nope" });
    expect(items.status).toBe(400);
  });
});
