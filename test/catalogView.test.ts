import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("catalog item view", () => {
  it("returns the mug", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_view" });
    const res = await request(app).get("/catalog/items/mug").set("authorization", `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
  });
});
