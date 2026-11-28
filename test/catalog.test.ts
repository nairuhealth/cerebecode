import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("catalog carts", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/catalog/carts")
      .send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 1 }] });
    expect(res.status).toBe(401);
  });

  it("prices a cart with the configured tax", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_cat" });
    const res = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${login.body.token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 1 }] });
    expect(res.status).toBe(201);
    expect(res.body.totalCents).toBe(1299);
    expect(res.body.subtotalCents).toBe(1200);
  });
});
