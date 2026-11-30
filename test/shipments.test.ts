import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

async function bearer(app: ReturnType<typeof createApp>, userId: string): Promise<string> {
  const login = await request(app).post("/login").send({ userId });
  return login.body.token as string;
}

const stop = { line1: "1 Market St", city: "San Francisco", postalCode: "94107" };

describe("shipments", () => {
  it("requires a session", async () => {
    const app = createApp();
    const res = await request(app).post("/shipments").send({ carrier: "ground", service: "ground", shipOn: "2026-12-01", stop });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "a valid session is required" });
  });

  it("rejects a shipment that is missing a stop or a date", async () => {
    const app = createApp();
    const token = await bearer(app, "ship_buyer_invalid");
    const missingStop = await request(app)
      .post("/shipments")
      .set("authorization", `Bearer ${token}`)
      .send({ carrier: "ground", service: "ground", shipOn: "2026-12-02" });
    expect(missingStop.status).toBe(400);
    expect(missingStop.body).toEqual({ error: "stop is required" });
    const missingDate = await request(app)
      .post("/shipments")
      .set("authorization", `Bearer ${token}`)
      .send({ carrier: "ground", service: "ground", stop });
    expect(missingDate.status).toBe(400);
    expect(missingDate.body).toEqual({ error: "shipOn is required" });
  });

  it("schedules a ground shipment and lists it", async () => {
    const app = createApp();
    const token = await bearer(app, "ship_buyer_ok");
    const created = await request(app)
      .post("/shipments")
      .set("authorization", `Bearer ${token}`)
      .send({ carrier: "ground", service: "ground", shipOn: "2026-12-03", stop });
    expect(created.status).toBe(201);
    expect(created.body.quoteCents).toBe(500);
    expect(created.body.postalPrefix).toBe("941");
    expect(created.body.signature).toMatch(/^[a-f0-9]{64}$/);
    const listed = await request(app).get("/shipments").set("authorization", `Bearer ${token}`);
    expect(listed.status).toBe(200);
    expect(listed.body.shipments).toEqual([
      {
        id: created.body.id,
        carrier: "ground",
        service: "ground",
        shipOn: "2026-12-03",
        stop,
        postalPrefix: "941",
        quoteCents: 500,
      },
    ]);
    const fetched = await request(app).get(`/shipments/${created.body.id}`).set("authorization", `Bearer ${token}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.id).toBe(created.body.id);
  });

  it("returns 404 for an unknown shipment", async () => {
    const app = createApp();
    const token = await bearer(app, "ship_buyer_missing");
    const res = await request(app).get("/shipments/missing").set("authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "shipment not found" });
  });
});
