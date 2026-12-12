import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import supertest from "supertest";
import { createApp } from "../../src/app.js";

// Sprint 3 F-09 (Issue #28) against a real PostgreSQL database.
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for integration tests.");
}

const db = new PrismaClient();
const app = createApp(db);
const borrower = supertest.agent(app);
const custodian = supertest.agent(app);
const accounts = {
  borrower: { email: "s3.borrower@example.test", password: "s3-borrower-password", role: "BORROWER" },
  custodian: { email: "s3.custodian@example.test", password: "s3-custodian-password", role: "CUSTODIAN" },
};
const users = {};
const DAY = 24 * 60 * 60 * 1000;

before(async () => {
  await db.borrowEvent.deleteMany();
  await db.borrowRequest.deleteMany();
  await db.session.deleteMany();
  await db.item.deleteMany();
  await db.user.deleteMany();
  for (const [key, account] of Object.entries(accounts)) {
    users[key] = await db.user.create({
      data: { email: account.email, displayName: key, role: account.role, passwordHash: await bcrypt.hash(account.password, 4) },
    });
  }
  for (const [agent, account] of [[borrower, accounts.borrower], [custodian, accounts.custodian]]) {
    assert.equal((await agent.post("/api/auth/login").send({ email: account.email, password: account.password })).status, 200);
  }
});

after(async () => {
  await db.$disconnect();
});

test("TEST-S3-I01 / AC-SRCH-01,02: search is case-insensitive over name and description, active items only", async () => {
  const projector = await db.item.create({ data: { name: "Projector A", description: "HDMI", totalQuantity: 1, availableQuantity: 1 } });
  const laptop = await db.item.create({ data: { name: "Laptop", description: "Has a projector port", totalQuantity: 1, availableQuantity: 1 } });
  await db.item.create({ data: { name: "Old projector", description: "Retired", totalQuantity: 1, availableQuantity: 1, active: false } });
  const cable = await db.item.create({ data: { name: "Cable", description: "USB-C", totalQuantity: 1, availableQuantity: 1 } });

  for (const q of ["projector", "PROJECTOR", "  Projector  "]) {
    const response = await borrower.get("/api/items").query({ q });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.items.map((i) => i.id).sort(), [projector.id, laptop.id].sort(), `q=${q}`);
  }
  const all = await borrower.get("/api/items");
  assert.deepEqual(all.body.items.map((i) => i.id).sort(), [projector.id, laptop.id, cable.id].sort());
});

test("TEST-S3-I02 / AC-SRCH-03: overlong query is 400 and anonymous search is 401", async () => {
  const tooLong = await borrower.get("/api/items").query({ q: "x".repeat(101) });
  assert.equal(tooLong.status, 400);
  const anonymous = await supertest(app).get("/api/items").query({ q: "x" });
  assert.equal(anonymous.status, 401);
});

test("TEST-S3-I03 / AC-RPT-01,02: utilization report reflects loans, statuses and overdue from the database", async () => {
  const kit = await db.item.create({ data: { name: "Report kit", description: "S3", totalQuantity: 10, availableQuantity: 5 } });
  const base = { borrowerId: users.borrower.id, itemId: kit.id, purpose: "Sprint 3 report" };
  await db.borrowRequest.create({ data: { ...base, quantity: 3, status: "APPROVED", dueAt: new Date(Date.now() - DAY) } });
  await db.borrowRequest.create({ data: { ...base, quantity: 2, status: "RETURN_REQUESTED", dueAt: new Date(Date.now() - DAY) } });
  await db.borrowRequest.create({ data: { ...base, quantity: 1, status: "PENDING", dueAt: new Date(Date.now() + DAY) } });

  const response = await custodian.get("/api/reports/utilization");
  assert.equal(response.status, 200);
  const row = response.body.items.find((i) => i.itemId === kit.id);
  assert.equal(row.onLoanQuantity, 5);
  assert.equal(row.availableQuantity, 5);
  assert.equal(row.consistent, true);
  assert.equal(row.overdueCount, 1);
  assert.equal(row.requests.PENDING, 1);
  assert.equal(row.requests.RETURN_REQUESTED, 1);
  assert.equal(response.body.totals.overdueCount, 1);
  assert.equal(response.body.totals.onLoanQuantity, 5);
});

test("TEST-S3-I04 / AC-RPT-03: report is custodian-only", async () => {
  const asBorrower = await borrower.get("/api/reports/utilization");
  assert.equal(asBorrower.status, 403);
  assert.equal(asBorrower.body.items, undefined);
  const anonymous = await supertest(app).get("/api/reports/utilization");
  assert.equal(anonymous.status, 401);
});
