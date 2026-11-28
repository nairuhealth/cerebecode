import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("catalog item view", () => {
  it("returns the mug price in integer cents", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_view" });
    const res = await request(app).get("/catalog/items/mug").set("authorization", `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ sku: "mug", unitPriceCents: 1200 });
    expect(res.body.unitPrice).toBeUndefined();
  });

  it("returns 404 for an unknown sku and 401 without a session", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_view_missing" });
    const missing = await request(app).get("/catalog/items/missing").set("authorization", `Bearer ${login.body.token}`);
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe("sku not found");
    const anon = await request(app).get("/catalog/items/mug");
    expect(anon.status).toBe(401);
  });
});
