import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("current session", () => {
  it("rejects a missing token", async () => {
    const app = createApp();
    const res = await request(app).get("/session");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "a valid session is required" });
  });

  it("rejects an unknown token", async () => {
    const app = createApp();
    const res = await request(app).get("/session").set("authorization", "Bearer not-a-session");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "a valid session is required" });
  });

  it("returns the token and expiry for the signed-in buyer", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "session_buyer" });
    expect(login.status).toBe(201);
    const res = await request(app).get("/session").set("authorization", `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body).toEqual({ token: login.body.token, expiresAt: login.body.expiresAt });
    expect(res.body.password).toBeUndefined();
    expect(res.body.userId).toBeUndefined();
  });
});
