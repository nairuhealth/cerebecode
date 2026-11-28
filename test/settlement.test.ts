import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { deliveredNotices } from "../src/settlement/buyerNotice.js";
import { SERVER_CREDIT_CENTS } from "../src/settlement/reserveCredit.js";

const passwords = new Map<string, string>();

async function bearer(app: ReturnType<typeof createApp>, userId = `set_${passwords.size}`): Promise<string> {
  const password = passwords.get(userId);
  const login = await request(app).post("/login").send(password === undefined ? { userId } : { userId, password });
  expect(login.status).toBe(201);
  if (typeof login.body.password === "string") passwords.set(userId, login.body.password);
  return login.body.token as string;
}

async function open(app: ReturnType<typeof createApp>, token: string, amountCents: number) {
  return request(app).post("/settlements").set("authorization", `Bearer ${token}`).send({ amountCents });
}

describe("settlements", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/settlements").send({ amountCents: 1000 });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("a valid session is required");
  });

  it("does not issue a session for a claimed buyer id", async () => {
    const app = createApp();
    const first = await request(app).post("/login").send({ userId: "set_claimed" });
    const stolen = await request(app).post("/login").send({ userId: "set_claimed" });
    expect(stolen.status).toBe(401);
    expect(stolen.body.token).toBeUndefined();
    const again = await request(app).post("/login").send({ userId: "set_claimed", password: first.body.password });
    expect(again.status).toBe(201);
  });

  it("opens against server credit and reserves it", async () => {
    const app = createApp();
    const token = await bearer(app, "set_open");
    const opened = await open(app, token, 1000);
    expect(opened.status).toBe(201);
    expect(opened.body.amountCents).toBe(1000);
    expect(opened.body.balanceCents).toBe(SERVER_CREDIT_CENTS);
    expect(opened.body.openingBalanceCents).toBe(SERVER_CREDIT_CENTS);
    const reserved = await request(app)
      .post(`/settlements/${opened.body.id}/reserve`)
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000 });
    expect(reserved.status).toBe(200);
    expect(reserved.body.remainingCents).toBe(SERVER_CREDIT_CENTS - 1000);
    const read = await request(app).get(`/settlements/${opened.body.id}`).set("authorization", `Bearer ${token}`);
    expect(read.body.balanceCents).toBe(SERVER_CREDIT_CENTS - 1000);
  });

  it("ignores a client balance and rejects a non-positive amount", async () => {
    const app = createApp();
    const token = await bearer(app, "set_amount");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 1 });
    expect(opened.status).toBe(201);
    expect(opened.body.balanceCents).toBe(SERVER_CREDIT_CENTS);
    const bad = await request(app).post("/settlements").set("authorization", `Bearer ${token}`).send({ amountCents: 0 });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe("amountCents must be a positive integer");
  });

  it("rejects a reserve larger than available credit", async () => {
    const app = createApp();
    const token = await bearer(app, "set_reserve");
    const opened = await open(app, token, SERVER_CREDIT_CENTS);
    const res = await request(app)
      .post(`/settlements/${opened.body.id}/reserve`)
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: SERVER_CREDIT_CENTS + 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("insufficient credit");
  });

  it("does not let concurrent reserves overdraw credit", async () => {
    const app = createApp();
    const token = await bearer(app, "set_race");
    const opened = await open(app, token, 400_000);
    const [left, right] = await Promise.all([
      request(app).post(`/settlements/${opened.body.id}/reserve`).set("authorization", `Bearer ${token}`).send({ amountCents: 300_000 }),
      request(app).post(`/settlements/${opened.body.id}/reserve`).set("authorization", `Bearer ${token}`).send({ amountCents: 300_000 }),
    ]);
    expect([left.status, right.status].sort()).toEqual([200, 400]);
    const read = await request(app).get(`/settlements/${opened.body.id}`).set("authorization", `Bearer ${token}`);
    expect(read.body.balanceCents).toBe(SERVER_CREDIT_CENTS - 300_000);
  });

  it("captures once and refuses a second settlement that would exceed credit", async () => {
    const app = createApp();
    const token = await bearer(app, "set_capture");
    const first = await open(app, token, 300_000);
    const second = await open(app, token, 300_000);
    const captured = await request(app).post(`/settlements/${first.body.id}/capture`).set("authorization", `Bearer ${token}`);
    expect(captured.body).toEqual({ id: first.body.id, captured: true });
    const again = await request(app).post(`/settlements/${first.body.id}/capture`).set("authorization", `Bearer ${token}`);
    expect(again.status).toBe(200);
    expect(again.body.captured).toBe(true);
    const read = await request(app).get(`/settlements/${first.body.id}`).set("authorization", `Bearer ${token}`);
    expect(read.body.balanceCents).toBe(SERVER_CREDIT_CENTS - 300_000);
    const other = await request(app).post(`/settlements/${second.body.id}/capture`).set("authorization", `Bearer ${token}`);
    expect(other.status).toBe(400);
    expect(other.body.error).toBe("insufficient credit");
    const after = await request(app).get(`/settlements/${second.body.id}`).set("authorization", `Bearer ${token}`);
    expect(after.body.balanceCents).toBe(SERVER_CREDIT_CENTS - 300_000);
    expect(after.body.captured).toBe(false);
  });

  it("queues a notice for the owning buyer only", async () => {
    const app = createApp();
    const owner = await bearer(app, "set_notice");
    const other = await bearer(app, "set_other");
    const opened = await open(app, owner, 1000);
    const denied = await request(app).post(`/settlements/${opened.body.id}/notify`).set("authorization", `Bearer ${other}`);
    expect(denied.status).toBe(404);
    const queued = await request(app).post(`/settlements/${opened.body.id}/notify`).set("authorization", `Bearer ${owner}`);
    expect(queued.status).toBe(202);
    expect(deliveredNotices()).toContain(opened.body.id);
  });

  it("loads only the signed-in buyer's context", async () => {
    const app = createApp();
    const token = await bearer(app, "set_context");
    const ok = await request(app).post("/settlements/context").set("authorization", `Bearer ${token}`).send({ accountId: "set_context" });
    expect(ok.body).toEqual({ accountId: "set_context", termsDays: 30 });
    const mismatch = await request(app)
      .post("/settlements/context")
      .set("authorization", `Bearer ${token}`)
      .send({ accountId: "someone_else" });
    expect(mismatch.status).toBe(403);
    const missing = await request(app).post("/settlements/context").set("authorization", `Bearer ${token}`).send({});
    expect(missing.status).toBe(400);
  });

  it("returns json for a malformed settlement body", async () => {
    const app = createApp();
    const token = await bearer(app, "set_json");
    const res = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .set("content-type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("invalid json");
  });
});
