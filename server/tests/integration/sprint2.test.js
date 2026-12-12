import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import supertest from "supertest";
import { createApp } from "../../src/app.js";

// Sprint 2 F-07 (Issue #26) and F-08 (Issue #27) against a real PostgreSQL database.
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for integration tests.");
}

const db = new PrismaClient();
const app = createApp(db);
const borrower = supertest.agent(app);
const otherBorrower = supertest.agent(app);
const custodian = supertest.agent(app);

const accounts = {
  borrower: { email: "s2.borrower@example.test", password: "s2-borrower-password", role: "BORROWER", displayName: "S2 Borrower" },
  other: { email: "s2.other@example.test", password: "s2-other-password", role: "BORROWER", displayName: "S2 Other" },
  custodian: { email: "s2.custodian@example.test", password: "s2-custodian-password", role: "CUSTODIAN", displayName: "S2 Custodian" },
};

const DAY = 24 * 60 * 60 * 1000;
// Bangkok calendar date `offset` days from today, computed independently of the code under test.
const bangkokDate = (offset) => new Date(Date.now() + 7 * 60 * 60 * 1000 + offset * DAY).toISOString().slice(0, 10);
const endOfBangkokDay = (offset) => new Date(`${bangkokDate(offset)}T23:59:59.999+07:00`);

const users = {};
const stockOf = async (itemId) => (await db.item.findUnique({ where: { id: itemId } })).availableQuantity;
const countFor = (itemId) => db.borrowRequest.count({ where: { itemId } });
const newItem = (name, quantity) =>
  db.item.create({ data: { name, description: "Sprint 2 test item", totalQuantity: quantity, availableQuantity: quantity } });

before(async () => {
  await db.borrowEvent.deleteMany();
  await db.borrowRequest.deleteMany();
  await db.session.deleteMany();
  await db.item.deleteMany();
  await db.user.deleteMany();
  for (const [key, account] of Object.entries(accounts)) {
    users[key] = await db.user.create({
      data: {
        email: account.email,
        displayName: account.displayName,
        role: account.role,
        passwordHash: await bcrypt.hash(account.password, 4),
      },
    });
  }
  for (const [agent, account] of [[borrower, accounts.borrower], [otherBorrower, accounts.other], [custodian, accounts.custodian]]) {
    const login = await agent.post("/api/auth/login").send({ email: account.email, password: account.password });
    assert.equal(login.status, 200);
  }
});

after(async () => {
  await db.$disconnect();
});

test("TEST-S2-I01 / AC-DUE-01,02: due date boundaries on request creation persist or reject", async () => {
  const kit = await newItem("S2 due-date kit", 5);
  const body = (dueDate) => ({ itemId: kit.id, quantity: 1, purpose: "Sprint 2 due date check", dueDate });

  const today = await borrower.post("/api/borrow-requests").send(body(bangkokDate(0)));
  assert.equal(today.status, 201);
  const lastDay = await borrower.post("/api/borrow-requests").send(body(bangkokDate(14)));
  assert.equal(lastDay.status, 201);

  const stored = await db.borrowRequest.findUnique({ where: { id: lastDay.body.request.id } });
  assert.equal(stored.dueAt.toISOString(), endOfBangkokDay(14).toISOString());
  assert.equal(stored.status, "PENDING");

  for (const dueDate of [undefined, bangkokDate(-1), bangkokDate(15), "2026-02-30"]) {
    const rejected = await borrower.post("/api/borrow-requests").send(body(dueDate));
    assert.equal(rejected.status, 400, `dueDate ${dueDate}`);
  }
  assert.equal(await countFor(kit.id), 2);
  assert.equal(await stockOf(kit.id), 5);
});

test("TEST-S2-I02 / AC-DUE-03,04: overdue list is custodian-only and contains only late APPROVED loans", async () => {
  const kit = await newItem("S2 overdue kit", 10);
  const base = { itemId: kit.id, quantity: 1, purpose: "Inserted as existing data" };
  const late = await db.borrowRequest.create({
    data: { ...base, borrowerId: users.borrower.id, status: "APPROVED", dueAt: endOfBangkokDay(-1) },
  });
  const notYetDue = await db.borrowRequest.create({
    data: { ...base, borrowerId: users.borrower.id, status: "APPROVED", dueAt: endOfBangkokDay(1) },
  });
  await db.borrowRequest.create({
    data: { ...base, borrowerId: users.other.id, status: "PENDING", dueAt: endOfBangkokDay(-1) },
  });
  const undated = await db.borrowRequest.create({
    data: { ...base, borrowerId: users.borrower.id, status: "APPROVED", dueAt: null },
  });

  const asCustodian = await custodian.get("/api/borrow-requests/overdue");
  assert.equal(asCustodian.status, 200);
  assert.deepEqual(asCustodian.body.requests.map((r) => r.id), [late.id]);
  assert.equal(asCustodian.body.requests[0].overdue, true);

  const asBorrower = await borrower.get("/api/borrow-requests/overdue");
  assert.equal(asBorrower.status, 403);
  assert.equal(asBorrower.body.requests, undefined);

  const own = await borrower.get("/api/borrow-requests");
  const flags = Object.fromEntries(own.body.requests.map((r) => [r.id, r.overdue]));
  assert.equal(flags[late.id], true);
  assert.equal(flags[notYetDue.id], false);
  assert.equal(flags[undated.id], false);
});

test("TEST-S2-I03 / AC-DUE-05: a PENDING request past its due date cannot be approved", async () => {
  const kit = await newItem("S2 expired kit", 5);
  const expired = await db.borrowRequest.create({
    data: {
      borrowerId: users.borrower.id, itemId: kit.id, quantity: 1, purpose: "Due date already passed",
      dueAt: endOfBangkokDay(-1),
    },
  });

  const response = await custodian.post(`/api/borrow-requests/${expired.id}/approve`);
  assert.equal(response.status, 409);
  assert.equal(await stockOf(kit.id), 5);
  assert.equal((await db.borrowRequest.findUnique({ where: { id: expired.id } })).status, "PENDING");
});

test("TEST-S2-I04 / AC-RET-01..04: two-step return restores stock once, with role and ownership checks", async () => {
  const kit = await newItem("S2 return kit", 3);
  const created = await borrower.post("/api/borrow-requests").send({
    itemId: kit.id, quantity: 2, purpose: "Two-step return", dueDate: bangkokDate(7),
  });
  assert.equal(created.status, 201);
  const id = created.body.request.id;
  assert.equal((await custodian.post(`/api/borrow-requests/${id}/approve`)).status, 200);
  assert.equal(await stockOf(kit.id), 1);

  const stranger = await otherBorrower.post(`/api/borrow-requests/${id}/return`);
  assert.equal(stranger.status, 403);

  const reported = await borrower.post(`/api/borrow-requests/${id}/return`);
  assert.equal(reported.status, 200);
  assert.equal(reported.body.request.status, "RETURN_REQUESTED");
  assert.equal(await stockOf(kit.id), 1);

  const borrowerConfirm = await borrower.post(`/api/borrow-requests/${id}/confirm-return`);
  assert.equal(borrowerConfirm.status, 403);
  assert.equal(await stockOf(kit.id), 1);

  const confirmed = await custodian.post(`/api/borrow-requests/${id}/confirm-return`);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.request.status, "RETURNED");
  assert.equal(await stockOf(kit.id), 3);

  const persisted = await db.borrowRequest.findUnique({ where: { id } });
  assert.equal(persisted.status, "RETURNED");
  assert.equal(persisted.returnConfirmedById, users.custodian.id);
  assert.ok(persisted.returnRequestedAt <= persisted.returnedAt);

  const again = await custodian.post(`/api/borrow-requests/${id}/confirm-return`);
  assert.equal(again.status, 409);
  assert.equal(await stockOf(kit.id), 3);
});

test("TEST-S2-I05 / AC-RET-05: a loan reported after its due date is marked returnedLate", async () => {
  const kit = await newItem("S2 late kit", 4);
  const lateLoan = await db.borrowRequest.create({
    data: {
      borrowerId: users.borrower.id, itemId: kit.id, quantity: 1, purpose: "Late loan",
      status: "APPROVED", dueAt: endOfBangkokDay(-2),
    },
  });
  await db.item.update({ where: { id: kit.id }, data: { availableQuantity: 3 } });

  assert.equal((await borrower.post(`/api/borrow-requests/${lateLoan.id}/return`)).status, 200);
  const confirmed = await custodian.post(`/api/borrow-requests/${lateLoan.id}/confirm-return`);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.request.returnedLate, true);
  assert.equal(confirmed.body.request.overdue, false);
  assert.equal(await stockOf(kit.id), 4);
});
