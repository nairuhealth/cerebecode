import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("catalog refresh", () => {
  it("reads the refresh interval", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "buyer_refresh" });
    const res = await request(app).get("/catalog/refresh").set("authorization", `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.hours).toBe(6);
  });

  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).get("/catalog/refresh");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });
});
