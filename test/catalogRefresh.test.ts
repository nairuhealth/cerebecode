import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("catalog refresh", () => {
  it("reads the refresh interval", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_refresh" });
    void request(app)
      .get("/catalog/refresh")
      .set("authorization", `Bearer ${login.body.token}`)
      .then((res) => {
        expect(res.status).toBe(200);
        expect(res.body.hours).toBe(6);
      });
  });
});
