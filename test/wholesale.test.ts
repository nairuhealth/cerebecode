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

  it("does not issue a session for a buyer id that is already claimed", async () => {
    const app = createApp();
    const first = await request(app).post("/login").send({ userId: "claimed_buyer" });
    expect(first.status).toBe(201);
    const stolen = await request(app).post("/login").send({ userId: "claimed_buyer" });
    expect(stolen.status).toBe(401);
    expect(stolen.body.error).toBe("invalid credentials");
    expect(stolen.body.token).toBeUndefined();
    const wrong = await request(app).post("/login").send({ userId: "claimed_buyer", password: "nope" });
    expect(wrong.status).toBe(401);
    const again = await request(app).post("/login").send({ userId: "claimed_buyer", password: first.body.password });
    expect(again.status).toBe(201);
    expect(typeof again.body.token).toBe("string");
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

  it("assigns distinct account numbers", async () => {
    const app = createApp();
    const firstToken = await bearer(app);
    const secondToken = await bearer(app);
    const first = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${firstToken}`).send({ name: "North" });
    const second = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${secondToken}`).send({ name: "South" });
    expect(first.body.accountNumber).not.toBe(second.body.accountNumber);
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
      .send({ totalCents: 29 });
    expect(small.status).toBe(200);
    expect(small.body.appliedCents).toBe(29);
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
      .query({ openedAt: String(openedAt), now: String(openedAt + NET_30_MS) })
      .set("authorization", `Bearer ${token}`);
    expect(onCutoff.status).toBe(200);
    expect(onCutoff.body.open).toBe(true);
    const after = await request(app)
      .get("/wholesale/terms")
      .query({ openedAt: String(openedAt), now: String(openedAt + NET_30_MS + 1) })
      .set("authorization", `Bearer ${token}`);
    expect(after.body.open).toBe(false);
    const before = await request(app)
      .get("/wholesale/terms")
      .query({ openedAt: String(openedAt), now: String(openedAt - 1) })
      .set("authorization", `Bearer ${token}`);
    expect(before.body.open).toBe(false);
  });

  it("rejects blank net-terms timestamps", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/wholesale/terms?openedAt=&now=10").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("openedAt and now must be integers");
  });

  it("returns the same account number for the buyer", async () => {
    const app = createApp();
    const token = await bearer(app);
    const opened = await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const first = await request(app).get("/wholesale/accounts/me/number").set("authorization", `Bearer ${token}`);
    const second = await request(app).get("/wholesale/accounts/me/number").set("authorization", `Bearer ${token}`);
    expect(first.body.accountNumber).toBe(opened.body.accountNumber);
    expect(second.body.accountNumber).toBe(first.body.accountNumber);
  });

  it("summarizes the open account in the configured currency", async () => {
    const app = createApp();
    const token = await bearer(app);
    await request(app).post("/wholesale/accounts").set("authorization", `Bearer ${token}`).send({ name: "Northwind" });
    const res = await request(app).get("/wholesale/accounts/me/summary").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.currency).toBe("USD");
    expect(res.body.currancy).toBeUndefined();
  });

  it("returns json for a malformed account body", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/wholesale/accounts")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid json");
  });
});
