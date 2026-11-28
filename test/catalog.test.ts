import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

async function bearer(app: ReturnType<typeof createApp>, userId: string): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  return login.body.token as string;
}

describe("catalog carts", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/catalog/carts")
      .send({ items: [{ sku: "mug", quantity: 1 }] });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });

  it("prices a cart from the catalog, ignoring the client price", async () => {
    const app = createApp();
    const token = await bearer(app, "buyer_cat");
    const res = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1, quantity: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(1299);
    expect(res.body.subtotalCents).toBe(1200);
    expect(res.body.items[0].unitPriceCents).toBe(1200);
  });

  it("rejects an empty cart and an unknown sku", async () => {
    const app = createApp();
    const token = await bearer(app, "buyer_limit");
    const empty = await request(app).post("/catalog/carts").set("authorization", `Bearer ${token}`).send({ items: [] });
    expect(empty.status).toBe(400);
    expect(empty.body.error).toBe("items are required");
    const missing = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "missing", quantity: 1 }] });
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe("sku not found");
    const badQty = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", quantity: 0 }] });
    expect(badQty.status).toBe(400);
    const huge = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", quantity: Number.MAX_SAFE_INTEGER }] });
    expect(huge.status).toBe(400);
    expect(huge.body.error).toContain("exceeds the supported range");
  });

  it("returns json for a malformed cart body", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_json" });
    const res = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${login.body.token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid json");
  });
});
