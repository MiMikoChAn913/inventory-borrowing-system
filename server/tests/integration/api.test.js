import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import supertest from "supertest";
import { createApp } from "../../src/app.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for integration tests.");
}

const db = new PrismaClient();
const app = createApp(db);
const borrower = supertest.agent(app);
const custodian = supertest.agent(app);
const otherBorrower = supertest.agent(app);

const credentials = {
  borrower: { email: "borrower.integration@example.test", password: "borrower-test-password" },
  custodian: { email: "custodian.integration@example.test", password: "custodian-test-password" },
  other: { email: "other.integration@example.test", password: "other-test-password" },
};

let item;

// Sprint 2 (FR-08): new requests carry a due date; today + 7 in Bangkok.
const dueDate = new Date(Date.now() + 7 * 60 * 60 * 1000 + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

before(async () => {
  await db.borrowEvent.deleteMany();
  await db.borrowRequest.deleteMany();
  await db.session.deleteMany();
  await db.item.deleteMany();
  await db.user.deleteMany();

  await db.user.createMany({
    data: [
      {
        email: credentials.borrower.email,
        displayName: "Integration Borrower",
        passwordHash: await bcrypt.hash(credentials.borrower.password, 4),
        role: "BORROWER",
      },
      {
        email: credentials.custodian.email,
        displayName: "Integration Custodian",
        passwordHash: await bcrypt.hash(credentials.custodian.password, 4),
        role: "CUSTODIAN",
      },
      {
        email: credentials.other.email,
        displayName: "Other Borrower",
        passwordHash: await bcrypt.hash(credentials.other.password, 4),
        role: "BORROWER",
      },
    ],
  });

  item = await db.item.create({
    data: {
      name: "Integration projector",
      description: "Test-only projector",
      totalQuantity: 2,
      availableQuantity: 2,
    },
  });
});

after(async () => {
  await db.$disconnect();
});

test("AC-AUTH-01: protected endpoint rejects unauthenticated request", async () => {
  const response = await supertest(app).get("/api/items");
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, "UNAUTHENTICATED");
});

test("AC-AUTH-02: invalid password is rejected and valid users receive sessions", async () => {
  const invalid = await supertest(app).post("/api/auth/login").send({
    email: credentials.borrower.email,
    password: "wrong-password",
  });
  assert.equal(invalid.status, 401);

  for (const [agent, account] of [
    [borrower, credentials.borrower],
    [custodian, credentials.custodian],
    [otherBorrower, credentials.other],
  ]) {
    const response = await agent.post("/api/auth/login").send(account);
    assert.equal(response.status, 200);
    assert.match(response.headers["set-cookie"][0], /HttpOnly/);
  }
});

test("AC-AUTH-03: borrower cannot perform custodian operation", async () => {
  const response = await borrower.post("/api/items").send({
    name: "Forbidden item",
    description: "Borrower must not create this",
    totalQuantity: 1,
  });
  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, "FORBIDDEN");
});

test("AC-BR-01/04, AC-RET-01/02 (S2 rev of AC-BR-05): request, approval, return and confirmation persist through the API and database", async () => {
  const created = await borrower.post("/api/borrow-requests").send({
    itemId: item.id,
    quantity: 1,
    purpose: "Use in the CPE 334 classroom demonstration",
    dueDate,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.request.status, "PENDING");

  const requestId = created.body.request.id;
  const approved = await custodian.post(`/api/borrow-requests/${requestId}/approve`);
  assert.equal(approved.status, 200);
  assert.equal(approved.body.request.status, "APPROVED");

  const afterApproval = await db.item.findUnique({ where: { id: item.id } });
  assert.equal(afterApproval.availableQuantity, 1);

  const forbiddenReturn = await otherBorrower.post(`/api/borrow-requests/${requestId}/return`);
  assert.equal(forbiddenReturn.status, 403);

  // Sprint 2 revision (F-08, FR-06/BR-06 v2.0): the Borrower's return is a report;
  // stock is restored only when the Custodian confirms.
  const returned = await borrower.post(`/api/borrow-requests/${requestId}/return`);
  assert.equal(returned.status, 200);
  assert.equal(returned.body.request.status, "RETURN_REQUESTED");
  assert.equal((await db.item.findUnique({ where: { id: item.id } })).availableQuantity, 1);

  const confirmed = await custodian.post(`/api/borrow-requests/${requestId}/confirm-return`);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.request.status, "RETURNED");

  const persisted = await db.borrowRequest.findUnique({ where: { id: requestId } });
  const afterReturn = await db.item.findUnique({ where: { id: item.id } });
  assert.equal(persisted.status, "RETURNED");
  assert.equal(afterReturn.availableQuantity, 2);

  // Issue #20 (UAT-06, BR-05): non-owner gets 403, not 409, for a returned request.
  const strangerAfterReturn = await otherBorrower.post(`/api/borrow-requests/${requestId}/return`);
  assert.equal(strangerAfterReturn.status, 403);
  assert.equal(strangerAfterReturn.body.error.code, "FORBIDDEN");
});

test("AC-BR-03: approval rejects unavailable quantity without changing stock", async () => {
  const created = await borrower.post("/api/borrow-requests").send({
    itemId: item.id,
    quantity: 2,
    purpose: "Reserve all projectors for a test",
    dueDate,
  });
  assert.equal(created.status, 201);

  await db.item.update({ where: { id: item.id }, data: { availableQuantity: 1 } });
  const response = await custodian.post(`/api/borrow-requests/${created.body.request.id}/approve`);
  assert.equal(response.status, 409);

  const unchanged = await db.item.findUnique({ where: { id: item.id } });
  assert.equal(unchanged.availableQuantity, 1);
});

// CR-L7-01 / Issue #23 (contract v1.1): new requests are capped at 3 units.
const createStockItem = (name, quantity) =>
  db.item.create({
    data: { name, description: "Lab 7 cap test item", totalQuantity: quantity, availableQuantity: quantity },
  });
const requestCount = (itemId) => db.borrowRequest.count({ where: { itemId } });
const stockOf = async (itemId) => (await db.item.findUnique({ where: { id: itemId } })).availableQuantity;

test("TEST-L7-I01 / AC-L7-01..03: new request accepts 3, rejects 4 with 400, keeps 409 for low stock", async () => {
  const kit = await createStockItem("Lab 7 Arduino kit", 10);

  const three = await borrower.post("/api/borrow-requests").send({ itemId: kit.id, quantity: 3, purpose: "Cap boundary: 3 units", dueDate });
  assert.equal(three.status, 201);
  assert.equal(three.body.request.status, "PENDING");
  assert.equal(await stockOf(kit.id), 10);

  const four = await borrower.post("/api/borrow-requests").send({ itemId: kit.id, quantity: 4, purpose: "Cap boundary: 4 units", dueDate });
  assert.equal(four.status, 400);
  assert.equal(four.body.error.code, "BAD_REQUEST");
  assert.equal(await requestCount(kit.id), 1);
  assert.equal(await stockOf(kit.id), 10);

  const lowStock = await createStockItem("Lab 7 low-stock kit", 2);
  const overStock = await borrower.post("/api/borrow-requests").send({ itemId: lowStock.id, quantity: 3, purpose: "Cap boundary: stock 2", dueDate });
  assert.equal(overStock.status, 409);
  assert.equal(await requestCount(lowStock.id), 0);
});

test("TEST-L7-I02 / AC-L7-04: a stored pre-v1.1 request for 4 units can still be approved and returned", async () => {
  const kit = await createStockItem("Lab 7 historical kit", 10);
  const owner = await db.user.findUnique({ where: { email: credentials.borrower.email } });
  const historical = await db.borrowRequest.create({
    data: { borrowerId: owner.id, itemId: kit.id, quantity: 4, purpose: "Created before contract v1.1" },
  });

  const approved = await custodian.post(`/api/borrow-requests/${historical.id}/approve`);
  assert.equal(approved.status, 200);
  assert.equal(await stockOf(kit.id), 6);

  const notOwner = await otherBorrower.post(`/api/borrow-requests/${historical.id}/return`);
  assert.equal(notOwner.status, 403);

  // Sprint 2 revision (F-08): owner reports the return, the Custodian's confirmation restores stock.
  const returned = await borrower.post(`/api/borrow-requests/${historical.id}/return`);
  assert.equal(returned.status, 200);
  assert.equal(returned.body.request.quantity, 4);
  assert.equal(await stockOf(kit.id), 6);
  const confirmed = await custodian.post(`/api/borrow-requests/${historical.id}/confirm-return`);
  assert.equal(confirmed.status, 200);
  assert.equal(await stockOf(kit.id), 10);
});

test("TEST-L7-I03 / AC-L7-05: guards still run first for quantity 4 (custodian 403, no session 401)", async () => {
  const kit = await createStockItem("Lab 7 guard kit", 10);
  const body = { itemId: kit.id, quantity: 4, purpose: "Guard order check", dueDate };

  const asCustodian = await custodian.post("/api/borrow-requests").send(body);
  assert.equal(asCustodian.status, 403);
  const anonymous = await supertest(app).post("/api/borrow-requests").send(body);
  assert.equal(anonymous.status, 401);
  assert.equal(await requestCount(kit.id), 0);
});

test("TEST-L7-I04 / AC-L7-05: custodian can still add inventory of 10 units through the API (cap is not on inventory)", async () => {
  const response = await custodian.post("/api/items").send({
    name: "Lab 7 inventory regression kit",
    description: "BR-08 must not cap inventory quantities",
    totalQuantity: 10,
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.item.totalQuantity, 10);
  assert.equal(response.body.item.availableQuantity, 10);

  const stored = await db.item.findUnique({ where: { id: response.body.item.id } });
  assert.equal(stored.totalQuantity, 10);
  assert.equal(stored.availableQuantity, 10);
});

test("AC-AUTH-04: logout invalidates the stored session", async () => {
  const logout = await borrower.post("/api/auth/logout");
  assert.equal(logout.status, 204);
  const me = await borrower.get("/api/auth/me");
  assert.equal(me.status, 401);
});
