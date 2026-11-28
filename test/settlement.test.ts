import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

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
    expect(reserved.body.remainingCents).toBe(4000);
  });

  it("rejects a non-positive amount", async () => {
    const app = createApp();
    const token = await bearer(app);
    const res = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 0, balanceCents: 5000 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("amountCents and balanceCents must be integers");
  });

  it("rejects a reserve larger than the balance", async () => {
    const app = createApp();
    const token = await bearer(app, "reserve_buyer");
    const opened = await request(app)
      .post("/settlements")
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000, balanceCents: 500 });
    const res = await request(app)
      .post(`/settlements/${opened.body.id}/reserve`)
      .set("authorization", `Bearer ${token}`)
      .send({ amountCents: 1000 });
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
    expect(typeof res.body.samples).toBe("number");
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
});
