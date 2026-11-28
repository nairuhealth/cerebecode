import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe.skip("catalog cart validation", () => {
  it("rejects an empty cart", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_limit" });
    const res = await request(app)
      .post("/catalog/carts")
      .set("authorization", `Bearer ${login.body.token}`)
      .send({ items: [] });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("items are required");
  });
});
