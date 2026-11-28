import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";

describe("json client errors", () => {
  it("returns json for a malformed body", async () => {
    const app = createApp();
    const res = await request(app).post("/login").set("content-type", "application/json").send("{");
    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body).toEqual({ error: "invalid json" });
  });

  it("returns json when the body is too large", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/login")
      .set("content-type", "application/json")
      .send(`{"userId":"${"a".repeat(200_000)}"}`);
    expect(res.status).toBe(413);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body).toEqual({ error: "request body is too large" });
  });

  it("returns json for an unsupported charset", async () => {
    const app = createApp();
    const res = await request(app).post("/login").set("content-type", "application/json; charset=bogus").send("{}");
    expect(res.status).toBe(415);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body).toEqual({ error: "unsupported charset" });
  });

  it("returns json for an unsupported content encoding", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/login")
      .set("content-type", "application/json")
      .set("content-encoding", "br")
      .send("{}");
    expect(res.status).toBe(415);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body).toEqual({ error: "unsupported content encoding" });
  });

  it("returns json for a corrupt gzip body", async () => {
    const app = createApp();
    const res = await request(app)
      .post("/login")
      .set("content-type", "application/json")
      .set("content-encoding", "gzip")
      .send(Buffer.from([1, 2, 3, 4]));
    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toContain("application/json");
    expect(res.body).toEqual({ error: "invalid request body" });
  });

  it("leaves a non-parser client error unchanged", async () => {
    const app = createApp();
    const res = await request(app).post("/login").send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "userId is required" });
  });

  it("still accepts a normal json login", async () => {
    const app = createApp();
    const res = await request(app).post("/login").send({ userId: "json_ok" });
    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe("string");
    expect(typeof res.body.expiresAt).toBe("number");
  });
});
