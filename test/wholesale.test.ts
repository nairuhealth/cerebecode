import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { applyAvailableCredit } from "../src/wholesale/availableCredit.js";
import { NET_30_MS } from "../src/wholesale/netTerms.js";

let buyerSeq = 0;

async function bearer(app: ReturnType<typeof createApp>, userId = `buyer_${++buyerSeq}`): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  expect(login.status).toBe(201);
  expect(typeof login.body.token).toBe("string");
  expect(typeof login.body.expiresAt).toBe("number");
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
    expect(opened.body.accountNumber).toMatch(/^AC-\d+$/);
    const got = await request(app).get("/wholesale/accounts/me").set("authorization", `Bearer ${token}`);
    expect(got.status).toBe(200);
    expect(got.body.id).toBe(opened.body.id);
  });

  it("does not return another buyer's account", async () => {
    const app = createApp();
    const owner = await bearer(app);
    const other = await bearer(app);
    const opened = await request(app)
      .post("/wholesale/accounts")
      .set("authorization", `Bearer ${owner}`)
      .send({ name: "Northwind" });
    expect(opened.status).toBe(201);
    const otherRead = await request(app).get("/wholesale/accounts/me").set("authorization", `Bearer ${other}`);
    expect(otherRead.status).toBe(404);
    expect(otherRead.body.error).toBe("account not found");
    const ownerRead = await request(app).get("/wholesale/accounts/me").set("authorization", `Bearer ${owner}`);
    expect(ownerRead.body.id).toBe(opened.body.id);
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
    const first = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    expect(first.status).toBe(201);
    const again = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    expect(again.status).toBe(409);
    expect(again.body.error).toBe("account already exists");
  });

  it("reads missing accounts as 404", async () => {
    const app = createApp();
    const token = await bearer(app);
    const account = await request(app).get("/wholesale/accounts/me").set("authorization", `Bearer ${token}`);
    expect(account.status).toBe(404);
    expect(account.body.error).toBe("account not found");
    const summary = await request(app).get("/wholesale/accounts/me/summary").set("authorization", `Bearer ${token}`);
    expect(summary.status).toBe(404);
    const number = await request(app).get("/wholesale/accounts/me/number").set("authorization", `Bearer ${token}`);
    expect(number.status).toBe(404);
    const preview = await request(app)
      .post("/wholesale/credit-preview")
      .set("authorization", `Bearer ${token}`)
      .send({ totalCents: 100 });
    expect(preview.status).toBe(404);
  });

  it("applies stored credit in whole cents, including 29 cents", async () => {
    expect(applyAvailableCredit(29, 100)).toBe(29);
    const app = createApp();
    const token = await bearer(app);
    await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const small = await request(app)
      .post("/wholesale/credit-preview")
      .set("authorization", `Bearer ${token}`)
      .send({ totalCents: 29, availableCents: 1 });
    expect(small.status).toBe(200);
    expect(small.body.appliedCents).toBe(29);
    const capped = await request(app)
      .post("/wholesale/credit-preview")
      .set("authorization", `Bearer ${token}`)
      .send({ totalCents: 300_000 });
    expect(capped.body.appliedCents).toBe(250_000);
  });

  it("rejects a fractional credit preview", async () => {
    const app = createApp();
    const token = await bearer(app);
    await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const res = await request(app)
      .post("/wholesale/credit-preview")
      .set("authorization", `Bearer ${token}`)
      .send({ totalCents: 10.5 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("totalCents must be a non-negative integer");
  });

  it("treats the net-30 window as thirty days in milliseconds", async () => {
    const app = createApp();
    const token = await bearer(app);
    const openedAt = 1_700_000_000_000;
    const onCutoff = await request(app)
      .get("/wholesale/terms")
      .query({ openedAt, now: openedAt + NET_30_MS })
      .set("authorization", `Bearer ${token}`);
    expect(onCutoff.status).toBe(200);
    expect(onCutoff.body.open).toBe(true);
    const after = await request(app)
      .get("/wholesale/terms")
      .query({ openedAt, now: openedAt + NET_30_MS + 1 })
      .set("authorization", `Bearer ${token}`);
    expect(after.status).toBe(200);
    expect(after.body.open).toBe(false);
  });

  it("rejects non-integer net-terms timestamps", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .get("/wholesale/terms")
      .query({ openedAt: "yesterday", now: 2 })
      .set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("openedAt and now must be integers");
  });

  it("returns the same account number for the buyer", async () => {
    const app = createApp();
    const token = await bearer(app);
    const opened = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const first = await request(app).get("/wholesale/accounts/me/number").set("authorization", `Bearer ${token}`);
    const second = await request(app).get("/wholesale/accounts/me/number").set("authorization", `Bearer ${token}`);
    expect(first.status).toBe(200);
    expect(first.body.accountNumber).toBe(opened.body.accountNumber);
    expect(second.body.accountNumber).toBe(first.body.accountNumber);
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

  it("prices a price-book sku and rejects an unknown one", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/wholesale/price-book/mug").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.unitPriceCents).toBe(1200);
    const missing = await request(app).get("/wholesale/price-book/missing").set("authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe("sku not found");
    const unauthenticated = await request(app).get("/wholesale/price-book/mug");
    expect(unauthenticated.status).toBe(401);
  });

  it("accepts a string delivery memo and rejects a non-string", async () => {
    const app = createApp();
    const token = await bearer(app);
    const ok = await request(app)
      .post("/wholesale/memo-check")
      .set("authorization", `Bearer ${token}`)
      .send({ memo: "leave at the dock" });
    expect(ok.status).toBe(204);
    const bad = await request(app).post("/wholesale/memo-check").set("authorization", `Bearer ${token}`).send({ memo: 12 });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe("memo must be a string");
  });

  it("accepts a long account code and rejects a short one", async () => {
    const app = createApp();
    const token = await bearer(app);
    const ok = await request(app).post("/wholesale/code-check").set("authorization", `Bearer ${token}`).send({ code: "NORTH" });
    expect(ok.status).toBe(204);
    const bad = await request(app).post("/wholesale/code-check").set("authorization", `Bearer ${token}`).send({ code: "N" });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe("account code is required");
  });

  it("summarizes the open account in the configured currency", async () => {
    const app = createApp();
    const token = await bearer(app);
    await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const res = await request(app).get("/wholesale/accounts/me/summary").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.creditLimitCents).toBe(250000);
    expect(res.body.currency).toBe("USD");
    expect(res.body.currancy).toBeUndefined();
  });

  it("quotes cents as a number and rejects a bad amount", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/wholesale/quote-cents").set("authorization", `Bearer ${token}`).send({ cents: 1299 });
    expect(res.status).toBe(200);
    expect(res.body.cents).toBe(1299);
    const bad = await request(app).post("/wholesale/quote-cents").set("authorization", `Bearer ${token}`).send({ cents: -1 });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe("cents must be a non-negative integer");
  });
});
