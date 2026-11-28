import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { deliveredNotices } from "../src/settlement/buyerNotice.js";
import { SERVER_CREDIT_CENTS } from "../src/settlement/reserveCredit.js";

async function bearer(app: ReturnType<typeof createApp>, userId = "buyer_set"): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  return login.body.token as string;
}

describe("settlements", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/settlements").send({ amountCents: 1000, balanceCents: 5000 });
    expect(res.status).toBe(401);
  });

  it("opens a settlement and reserves credit", async () => {
    const app = createApp();
    const token = await bearer(app);
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 5000 });
    expect(opened.status).toBe(201);
    expect(opened.body.amountCents).toBe(1000);
    const reserved = await request(app)
      .post(`/settlements/${opened.body.id}/reserve`)
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000 });
    expect(reserved.status).toBe(200);
    expect(reserved.body.remainingCents).toBe(SERVER_CREDIT_CENTS - 1000);
  });

  it("rejects a non-positive amount", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 0, balanceCents: 5000 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("amountCents must be a positive integer");
  });

  it("rejects a reserve larger than the balance", async () => {
    const app = createApp();
    const token = await bearer(app, "reserve_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 500 });
    expect(opened.status).toBe(201);
    const res = await request(app)
      .post(`/settlements/${opened.body.id}/reserve`)
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: SERVER_CREDIT_CENTS + 1 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("insufficient credit");
  });

  it("queues a buyer notice", async () => {
    const app = createApp();
    const token = await bearer(app, "notice_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 5000 });
    const res = await request(app).post(`/settlements/${opened.body.id}/notify`).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(202);
    expect(res.body.queued).toBe(true);
  });

  it("records a pick duration sample count", async () => {
    const app = createApp();
    const token = await bearer(app, "timing_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 5000 });
    const res = await request(app)
      .post(`/settlements/${opened.body.id}/timing`)
      .set("authorization", `Bearer ${token}`)
      .send({ ms: 12 });
    expect(res.status).toBe(200);
    expect(res.body.samples).toBe(1);
  });

  it("loads buyer context", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/settlements/context")
      .set("authorization", `Bearer ${token}`)
      .send({ accountId: "buyer_set" });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ accountId: "buyer_set", termsDays: 30 });
  });

  it("accepts a successful settlement log", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/settlements/log").set("authorization", `Bearer ${token}`).send({ ok: true });
    expect(res.status).toBe(200);
    expect(res.body.accepted).toBe(true);
  });

  it("records a successful result code", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).post("/settlements/result").set("authorization", `Bearer ${token}`).send({ statusCode: 200 });
    expect(res.status).toBe(200);
    expect(res.body.statusCode).toBe(200);
  });

  it("answers a ping", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app).get("/settlements/ping").query({ times: 2 }).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("accepts a pick log", async () => {
    const app = createApp();
    const token = await bearer(app, "pick_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 5000 });
    const res = await request(app).post(`/settlements/${opened.body.id}/pick-log`).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(204);
  });

  it("reads the shared remaining balance and rejects an oversized open", async () => {
    const app = createApp();
    const token = await bearer(app, "shared_buyer");
    const first = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 9_999_999 });
    const second = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000 });
    expect(first.body.openingBalanceCents).toBe(SERVER_CREDIT_CENTS);
    expect(second.body.balanceCents).toBe(SERVER_CREDIT_CENTS);
    const reserved = await request(app)
      .post(`/settlements/${first.body.id}/reserve`)
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000 });
    expect(reserved.body.remainingCents).toBe(SERVER_CREDIT_CENTS - 1000);
    const read = await request(app).get(`/settlements/${second.body.id}`).set("authorization", `Bearer ${token}`);
    expect(read.status).toBe(200);
    expect(read.body.balanceCents).toBe(SERVER_CREDIT_CENTS - 1000);
    expect(read.body.openingBalanceCents).toBe(SERVER_CREDIT_CENTS);
    const tooBig = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: SERVER_CREDIT_CENTS + 1 });
    expect(tooBig.status).toBe(400);
    expect(tooBig.body.error).toBe("amount exceeds available credit");
    const unsafe = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 2 ** 53 });
    expect(unsafe.status).toBe(400);
  });

  it("does not let concurrent reserves overdraw credit", async () => {
    const app = createApp();
    const token = await bearer(app, "race_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: SERVER_CREDIT_CENTS });
    const amount = 300_000;
    const [left, right] = await Promise.all([
      request(app).post(`/settlements/${opened.body.id}/reserve`).set("authorization", `Bearer ${token}`).send({ amountCents: amount }),
      request(app).post(`/settlements/${opened.body.id}/reserve`).set("authorization", `Bearer ${token}`).send({ amountCents: amount }),
    ]);
    const statuses = [left.status, right.status].sort();
    expect(statuses).toEqual([200, 400]);
    const read = await request(app).get(`/settlements/${opened.body.id}`).set("authorization", `Bearer ${token}`);
    expect(read.body.balanceCents).toBe(SERVER_CREDIT_CENTS - amount);
    expect(read.body.balanceCents).toBeGreaterThanOrEqual(0);
  });

  it("captures a settlement instead of hanging", async () => {
    const app = createApp();
    const token = await bearer(app, "capture_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 5000 });
    const res = await request(app).post(`/settlements/${opened.body.id}/capture`).set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: opened.body.id, captured: true });
    const missing = await request(app).post("/settlements/st_missing/capture").set("authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);
  });

  it("isolates settlement reads and notices by buyer", async () => {
    const app = createApp();
    const owner = await bearer(app, "owner_set");
    const other = await bearer(app, "other_set");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${owner}`)
      .send({ amountCents: 1000, balanceCents: 5000 });
    const read = await request(app).get(`/settlements/${opened.body.id}`).set("authorization", `Bearer ${other}`);
    expect(read.status).toBe(404);
    const notice = await request(app).post(`/settlements/${opened.body.id}/notify`).set("authorization", `Bearer ${other}`);
    expect(notice.status).toBe(404);
    const queued = await request(app).post(`/settlements/${opened.body.id}/notify`).set("authorization", `Bearer ${owner}`);
    expect(queued.status).toBe(202);
    expect(deliveredNotices()).toContain(opened.body.id);
    const anon = await request(app).get(`/settlements/${opened.body.id}`);
    expect(anon.status).toBe(401);
  });

  it("rejects another account's context and a missing account id", async () => {
    const app = createApp();
    const token = await bearer(app, "context_buyer");
    const mismatch = await request(app)
      .post("/settlements/context")
      .set("authorization", `Bearer ${token}`)
      .send({ accountId: "someone_else" });
    expect(mismatch.status).toBe(403);
    expect(mismatch.body.error).toBe("account not found");
    const missing = await request(app).post("/settlements/context").set("authorization", `Bearer ${token}`).send({});
    expect(missing.status).toBe(400);
  });

  it("counts failed settlement results and logs failures", async () => {
    const app = createApp();
    const token = await bearer(app, "result_buyer");
    const ok = await request(app).post("/settlements/result").set("authorization", `Bearer ${token}`).send({ statusCode: 200 });
    const failed = await request(app).post("/settlements/result").set("authorization", `Bearer ${token}`).send({ statusCode: 500 });
    expect(failed.status).toBe(200);
    expect(failed.body.failures).toBe(ok.body.failures + 1);
    const bad = await request(app).post("/settlements/result").set("authorization", `Bearer ${token}`).send({ statusCode: 99 });
    expect(bad.status).toBe(400);
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    const logged = await request(app).post("/settlements/log").set("authorization", `Bearer ${token}`).send({ ok: false });
    expect(logged.status).toBe(200);
    expect(logged.body.accepted).toBe(false);
    expect(spy).toHaveBeenCalledWith("settlement failed");
    spy.mockRestore();
  });

  it("rejects invalid pings and unknown pick logs", async () => {
    const app = createApp();
    const token = await bearer(app, "ping_buyer");
    const ping = await request(app).get("/settlements/ping").query({ times: 0 }).set("authorization", `Bearer ${token}`);
    expect(ping.status).toBe(400);
    expect(ping.body.error).toBe("times must be an integer from 1 to 5");
    const pick = await request(app).post("/settlements/st_missing/pick-log").set("authorization", `Bearer ${token}`);
    expect(pick.status).toBe(404);
    const signals = await request(app).post("/settlements/signals").set("authorization", `Bearer ${token}`);
    expect(signals.status).toBe(404);
  });
});
