import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

async function bearer(app: ReturnType<typeof createApp>, userId = "buyer_1"): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  return login.body.token as string;
}

describe("wholesale accounts", () => {
  it("requires a session to open an account", async () => {
    const app = createApp();
    const res = await request(app).post("/wholesale/accounts").send({ name: "Northwind" });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });

  it("opens an account and reads it back", async () => {
    const app = createApp();
    const token = await bearer(app);
    const opened = await request(app)
      .post("/wholesale/accounts")
      .set("authorization", `Bearer ${token}`)
      .send({ name: "Northwind" });
    expect(opened.status).toBe(201);
    expect(opened.body.name).toBe("Northwind");
    expect(opened.body.creditLimitCents).toBe(250000);
    expect(opened.body.termsDays).toBe(30);
    const got = await request(app).get("/wholesale/accounts/me").set("authorization", `Bearer ${token}`);
    expect(got.status).toBe(200);
    expect(got.body.id).toBe(opened.body.id);
  });

  it("rejects an empty account name", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: " " });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("name is required");
  });

  it("rejects a second account for the same buyer", async () => {
    const app = createApp();
    const token = await bearer(app);
    await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const again = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    expect(again.status).toBe(409);
    expect(again.body.error).toBe("account already exists");
  });

  it("applies whole-dollar available credit", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/wholesale/credit-preview")
      .set("authorization", `Bearer ${token}`)
      .send({ totalCents: 3000, availableCents: 1900 });
    expect(res.status).toBe(200);
    expect(res.body.appliedCents).toBe(1900);
  });

  it("rejects a fractional credit preview", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/wholesale/credit-preview")
      .set("authorization", `Bearer ${token}`)
      .send({ totalCents: 10.5, availableCents: 100 });
    expect(res.status).toBe(400);
  });

  it("treats a just-opened account as inside net terms", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .get("/wholesale/terms")
      .query({ openedAt: 1_000, now: 2_000 })
      .set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.open).toBe(true);
    expect(res.body.termsDays).toBe(30);
  });

  it("issues an account number", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/wholesale/accounts/me/number").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.accountNumber).toMatch(/^AC-\d+$/);
  });

  it("discounts a large wholesale subtotal", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/wholesale/discount")
      .set("authorization", `Bearer ${token}`)
      .send({ subtotalCents: 20_000 });
    expect(res.status).toBe(200);
    expect(res.body.discountCents).toBe(500);
  });

  it("rejects a bad discount subtotal", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/wholesale/discount").set("authorization", `Bearer ${token}`).send({ subtotalCents: -1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("subtotalCents must be a non-negative integer");
  });

  it("prices a price-book sku", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/wholesale/price-book/mug").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.unitPriceCents).toBe(1200);
  });

  it("returns 404 for an unknown sku", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/wholesale/price-book/missing").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe("sku not found");
  });

  it("accepts a string delivery memo", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/wholesale/memo-check")
      .set("authorization", `Bearer ${token}`)
      .send({ memo: "leave at the dock" });
    expect(res.status).toBe(204);
  });

  it("accepts a long account code", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/wholesale/code-check").set("authorization", `Bearer ${token}`).send({ code: "NORTH" });
    expect(res.status).toBe(204);
  });

  it("summarizes the open account", async () => {
    const app = createApp();
    const token = await bearer(app, "buyer_summary");
    await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const res = await request(app).get("/wholesale/accounts/me/summary").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.creditLimitCents).toBe(250000);
    expect(res.body.currency).toBe("USD");
  });

  it("quotes cents as a number", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/wholesale/quote-cents").set("authorization", `Bearer ${token}`).send({ cents: 1299 });
    expect(res.status).toBe(200);
    expect(res.body.cents).toBe(1299);
  });
});
