import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { MAX_ORDERS_PER_BUYER } from "../src/purchase/store.js";

const passwords = new Map<string, string>();

async function bearer(app: ReturnType<typeof createApp>, userId = `buyer_${passwords.size}`): Promise<string> {
  const password = passwords.get(userId);
  const login = await request(app).post("/login").send(password === undefined ? { userId } : { userId, password });
  expect(login.status).toBe(201);
  if (typeof login.body.password === "string") passwords.set(userId, login.body.password);
  return login.body.token as string;
}

describe("purchase orders", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/purchase-orders").send({ items: [{ sku: "mug", quantity: 1 }] });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });

  it("does not issue a session for a claimed buyer id", async () => {
    const app = createApp();
    const first = await request(app).post("/login").send({ userId: "po_claimed" });
    const stolen = await request(app).post("/login").send({ userId: "po_claimed" });
    expect(stolen.status).toBe(401);
    expect(stolen.body.token).toBeUndefined();
    const again = await request(app).post("/login").send({ userId: "po_claimed", password: first.body.password });
    expect(again.status).toBe(201);
  });

  it("prices a purchase order from the catalog and returns the pick list", async () => {
    const app = createApp();
    const token = await bearer(app, "po_owner");
    const created = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1, quantity: 1 }] });
    expect(created.status).toBe(201);
    expect(created.body.subtotalCents).toBe(1200);
    expect(created.body.totalCents).toBe(1299);
    const got = await request(app).get(`/purchase-orders/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(got.status).toBe(200);
    const pick = await request(app).get(`/purchase-orders/${created.body.id}/pick`).set("authorization", `Bearer ${token}`);
    expect(pick.body.lines).toEqual([{ sku: "mug", quantity: 1 }]);
    const listed = await request(app).get("/purchase-orders").set("authorization", `Bearer ${token}`);
    const paged = await request(app).get("/purchase-orders/page").query({ page: 0, pageSize: 100 }).set("authorization", `Bearer ${token}`);
    expect(listed.body.orders).toEqual(paged.body.orders);
  });

  it("rejects an empty order, an unknown sku, and a non-positive quantity", async () => {
    const app = createApp();
    const token = await bearer(app, "po_invalid");
    const empty = await request(app).post("/purchase-orders").set("authorization", `Bearer ${token}`).send({ items: [] });
    expect(empty.status).toBe(400);
    const unknown = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "missing", quantity: 1 }] });
    expect(unknown.status).toBe(400);
    const qty = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", quantity: 0 }] });
    expect(qty.status).toBe(400);
  });

  it("hides another buyer's order and pick list", async () => {
    const app = createApp();
    const owner = await bearer(app, "po_a");
    const other = await bearer(app, "po_b");
    const created = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${owner}`)
      .send({ items: [{ sku: "pen", quantity: 1 }] });
    const read = await request(app).get(`/purchase-orders/${created.body.id}`).set("authorization", `Bearer ${other}`);
    expect(read.status).toBe(404);
    const pick = await request(app).get(`/purchase-orders/${created.body.id}/pick`).set("authorization", `Bearer ${other}`);
    expect(pick.status).toBe(404);
  });

  it("rejects an unauthenticated catalog or list read and a bad page", async () => {
    const app = createApp();
    expect((await request(app).get("/purchase-orders/prices")).status).toBe(401);
    expect((await request(app).get("/purchase-orders")).status).toBe(401);
    const token = await bearer(app, "po_page");
    const page = await request(app).get("/purchase-orders/page").query({ page: -1, pageSize: 10 }).set("authorization", `Bearer ${token}`);
    expect(page.status).toBe(400);
    const huge = await request(app).get("/purchase-orders/page").query({ page: 0, pageSize: 100_000 }).set("authorization", `Bearer ${token}`);
    expect(huge.status).toBe(200);
    expect(huge.body.pageSize).toBe(100);
    const prices = await request(app).get("/purchase-orders/prices").set("authorization", `Bearer ${token}`);
    expect(prices.status).toBe(200);
    expect(prices.body[0]).toEqual({ sku: "mug", unitPriceCents: 1200 });
  });

  it("keeps accepted orders when the buyer is at capacity", async () => {
    const app = createApp();
    const token = await bearer(app, "po_cap");
    let firstId = "";
    for (let i = 0; i < MAX_ORDERS_PER_BUYER; i += 1) {
      const created = await request(app)
        .post("/purchase-orders")
        .set("authorization", `Bearer ${token}`)
        .send({ items: [{ sku: "pen", quantity: 1 }] });
      expect(created.status).toBe(201);
      if (i === 0) firstId = created.body.id;
    }
    const overflow = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "pen", quantity: 1 }] });
    expect(overflow.status).toBe(409);
    expect(overflow.body.error).toBe("order limit reached");
    const still = await request(app).get(`/purchase-orders/${firstId}`).set("authorization", `Bearer ${token}`);
    expect(still.status).toBe(200);
  });

  it("returns json for a malformed order body", async () => {
    const app = createApp();
    const token = await bearer(app, "po_json");
    const res = await request(app)
      .post("/purchase-orders")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid json");
  });
});
