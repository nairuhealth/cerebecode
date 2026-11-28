import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("logout", () => {
  it("rejects a missing token", async () => {
    const app = createApp();
    const res = await request(app).post("/logout");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "a valid session is required" });
  });

  it("rejects an unknown token", async () => {
    const app = createApp();
    const res = await request(app).post("/logout").set("authorization", "Bearer not-a-session");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "a valid session is required" });
  });

  it("revokes the current session", async () => {
    const app = createApp();
    const login = await request(app).post("/login").send({ userId: "logout_buyer" });
    expect(login.status).toBe(201);
    const token = login.body.token as string;
    const gone = await request(app).post("/logout").set("authorization", `Bearer ${token}`);
    expect(gone.status).toBe(200);
    expect(gone.body).toEqual({ token, expiresAt: login.body.expiresAt });
    const again = await request(app).post("/logout").set("authorization", `Bearer ${token}`);
    expect(again.status).toBe(401);
    expect(again.body).toEqual({ error: "a valid session is required" });
    const checkout = await request(app)
      .post("/checkout")
      .set("authorization", `Bearer ${token}`)
      .send({ items: [{ sku: "mug", unitPriceCents: 1200, quantity: 1 }] });
    expect(checkout.status).toBe(401);
  });
});
