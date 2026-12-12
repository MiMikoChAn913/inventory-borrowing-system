import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import supertest from "supertest";
import { createApp } from "../../src/app.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for integration tests.");
}

const db = new PrismaClient();
const now = new Date("2026-12-11T12:00:00.000Z");
const app = createApp(db, { now: () => now });
const borrower = supertest.agent(app);
const custodian = supertest.agent(app);
const borrowerId = randomUUID();
const custodianId = randomUUID();
const itemId = randomUUID();
const formulaItemId = randomUUID();
const inactiveItemId = randomUUID();
const snapshotItemId = randomUUID();
const itemIds = [itemId, formulaItemId, inactiveItemId, snapshotItemId];
const userIds = [borrowerId, custodianId];
const password = "csv-fixture-password";
const itemName = 'เครื่องฉาย, "HDMI"\r\nชุด A';
const endpoint = "/api/reports/utilization.csv";

before(async () => {
  const passwordHash = await bcrypt.hash(password, 4);
  const accounts = [
    { id: borrowerId, email: `${borrowerId}@example.test`, role: "BORROWER", displayName: "CSV Borrower", passwordHash },
    { id: custodianId, email: `${custodianId}@example.test`, role: "CUSTODIAN", displayName: "CSV Custodian", passwordHash },
  ];
  await db.user.createMany({ data: accounts });
  await borrower.post("/api/auth/login").send({ email: accounts[0].email, password }).expect(200);
  await custodian.post("/api/auth/login").send({ email: accounts[1].email, password }).expect(200);

  const item = { description: "CSV fixture", totalQuantity: 10, availableQuantity: 10 };
  await db.item.createMany({
    data: [
      { ...item, id: itemId, name: itemName, availableQuantity: 4 },
      { ...item, id: formulaItemId, name: "=1+1" },
      { ...item, id: inactiveItemId, name: "Inactive CSV fixture", active: false },
    ],
  });
  const request = { borrowerId, itemId, purpose: "CSV fixture", quantity: 1 };
  const pastDue = new Date("2026-12-10T16:59:59.999Z");
  await db.borrowRequest.createMany({
    data: [
      { ...request, status: "PENDING" },
      { ...request, status: "APPROVED", quantity: 3, dueAt: pastDue },
      { ...request, status: "REJECTED" },
      { ...request, status: "RETURN_REQUESTED", quantity: 2, dueAt: pastDue },
      { ...request, status: "RETURNED" },
    ],
  });
});

after(async () => {
  try {
    await db.borrowRequest.deleteMany({ where: { itemId: { in: itemIds } } });
    await db.item.deleteMany({ where: { id: { in: itemIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
  } finally {
    await db.$disconnect();
  }
});

test("TEST-S3-I05 / AC-RPT-04: the custodian CSV matches the JSON report and safely encodes names", async () => {
  const report = await custodian.get("/api/reports/utilization").expect(200);
  const row = report.body.items.find(({ itemId: id }) => id === itemId);
  assert.deepEqual(row, {
    itemId,
    name: itemName,
    totalQuantity: 10,
    availableQuantity: 4,
    onLoanQuantity: 5,
    consistent: false,
    requests: { PENDING: 1, APPROVED: 1, REJECTED: 1, RETURN_REQUESTED: 1, RETURNED: 1 },
    overdueCount: 1,
  });

  const response = await custodian.get(endpoint).expect(200);
  assert.match(response.headers["content-type"], /^text\/csv; charset=utf-8$/i);
  assert.equal(response.headers["content-disposition"], 'attachment; filename="borrowbox-utilization.csv"');
  assert.equal(response.headers["cache-control"], "private, no-store");
  assert.equal(response.text.split("\r\n", 1)[0],
    "itemId,name,totalQuantity,availableQuantity,onLoanQuantity,consistent,PENDING,APPROVED,REJECTED,RETURN_REQUESTED,RETURNED,overdueCount");
  assert.ok(response.text.includes(`\r\n${itemId},"เครื่องฉาย, ""HDMI""\r\nชุด A",10,4,5,false,1,1,1,1,1,1\r\n`));
  assert.ok(response.text.includes(`\r\n${formulaItemId},'=1+1,10,10,0,true,0,0,0,0,0,0\r\n`));
  assert.ok(!response.text.includes(inactiveItemId));
});

test("TEST-S3-I05 / AC-RPT-04: unauthorized callers cannot download the report", async () => {
  const forbidden = await borrower.get(endpoint).expect(403);
  assert.equal(forbidden.body.error.code, "FORBIDDEN");
  assert.equal(forbidden.headers["content-disposition"], undefined);

  const anonymous = await supertest(app).get(endpoint).expect(401);
  assert.equal(anonymous.body.error.code, "UNAUTHENTICATED");
  assert.equal(anonymous.headers["content-disposition"], undefined);
});

test("AC-RPT-01: JSON and CSV read stock and request statuses from the same snapshot", async () => {
  await db.item.create({
    data: { id: snapshotItemId, name: "Snapshot kit", description: "Snapshot fixture", totalQuantity: 10, availableQuantity: 10 },
  });
  const loan = await db.borrowRequest.create({
    data: { itemId: snapshotItemId, borrowerId, quantity: 3, purpose: "Snapshot fixture" },
  });
  const writeLoan = (status, availableQuantity) => db.$transaction([
    db.item.update({ where: { id: snapshotItemId }, data: { availableQuantity } }),
    db.borrowRequest.update({ where: { id: loan.id }, data: { status } }),
  ]);

  let commitAfterItemRead = () => writeLoan("APPROVED", 7);
  const snapshotClient = new PrismaClient();
  const snapshotDb = snapshotClient.$extends({
    query: {
      item: {
        async findMany({ args, query }) {
          const items = await query(args);
          await commitAfterItemRead();
          return items;
        },
      },
    },
  });
  const reportAgent = supertest.agent(createApp(snapshotDb, { now: () => now }));
  try {
    await reportAgent.post("/api/auth/login").send({ email: `${custodianId}@example.test`, password }).expect(200);
    const response = await reportAgent.get("/api/reports/utilization").expect(200);
    const row = response.body.items.find(({ itemId: id }) => id === snapshotItemId);
    assert.equal(row.consistent, true);
    assert.equal(row.availableQuantity, 10);
    assert.equal(row.onLoanQuantity, 0);
    assert.equal(row.requests.PENDING, 1);
    assert.equal(response.headers["cache-control"], "private, no-store");

    commitAfterItemRead = () => writeLoan("RETURNED", 10);
    const csv = await reportAgent.get(endpoint).expect(200);
    assert.ok(csv.text.includes(`\r\n${snapshotItemId},Snapshot kit,10,7,3,true,0,1,0,0,0,0\r\n`));
    assert.equal((await db.borrowRequest.findUniqueOrThrow({ where: { id: loan.id } })).status, "RETURNED");
  } finally {
    await snapshotClient.$disconnect();
  }
});
