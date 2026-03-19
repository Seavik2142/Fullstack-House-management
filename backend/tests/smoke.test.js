import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/room_rental_management";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { default: app } = await import("../src/app.js");

test("GET /api/health returns status ok", async () => {
  const response = await request(app).get("/api/health");

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, "ok");
});

test("POST /api/auth/login validates required fields", async () => {
  const response = await request(app).post("/api/auth/login").send({});

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.success, false);
});
