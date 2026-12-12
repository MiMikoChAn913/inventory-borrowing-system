import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import supertest from "supertest";
import { createApp } from "../../src/app.js";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for integration tests.");
}

const db = new PrismaClient();
const now = () => new Date("2026-12-12T03:00:00.000Z");
const app = createApp(db, { now });
const borrower = supertest.agent(app);
const otherBorrower = supertest.agent(app);
const custodian = supertest.agent(app);
const users = {};

before(async () => {
  await db.borrowEvent.deleteMany();
  await db.borrowRequest.deleteMany();
  await db.session.deleteMany();
  await db.item.deleteMany();
  await db.user.deleteMany();

  const password = "audit-integration-test-password";
  const passwordHash = await bcrypt.hash(password, 4);
  for (const [key, agent, role] of [
    ["borrower", borrower, "BORROWER"],
    ["other", otherBorrower, "BORROWER"],
    ["custodian", custodian, "CUSTODIAN"],
  ]) {
    const email = `audit.${key}@example.test`;
    users[key] = await db.user.create({ data: { email, displayName: key, role, passwordHash } });
    await agent.post("/api/auth/login").send({ email, password }).expect(200);
  }
});

after(async () => {
  await db.$disconnect();
});

const newItem = (name, quantity = 1) => db.item.create({
  data: { name, description: "Audit test item", totalQuantity: quantity, availableQuantity: quantity },
});

const requestsPath = "/api/borrow-requests";
const requestPath = (requestId) => `${requestsPath}/${requestId}`;
const eventsPath = (requestId) => `${requestPath(requestId)}/events`;
const storedEvents = (requestId) => db.borrowEvent.findMany({ where: { requestId } });

const newRequest = async (itemId, agent = borrower) => {
  const response = await agent.post(requestsPath)
    .send({ itemId, quantity: 1, dueDate: "2026-12-19", purpose: "Audit integration test" })
    .expect(201);
  return response.body.request.id;
};

const assertHistory = async (requestId, expected) => {
  const response = await custodian.get(eventsPath(requestId)).expect(200);
  const { events } = response.body;
  assert.deepEqual(events.map(({ actorId, fromStatus, toStatus }) => [actorId, fromStatus, toStatus]), expected);

  const persisted = await storedEvents(requestId);
  assert.equal(persisted.length, expected.length);
  assert.equal(new Set(events.map(({ id }) => id)).size, expected.length);
  assert.deepEqual(events.map(({ createdAt }) => createdAt), events.map(({ createdAt }) => createdAt).sort());

  const byId = new Map(persisted.map((event) => [event.id, event]));
  for (const event of events) {
    const stored = byId.get(event.id);
    assert.ok(stored, `event ${event.id} was not persisted`);
    assert.equal(event.requestId, requestId);
    assert.equal(stored.actorId, event.actorId);
    assert.equal(stored.fromStatus, event.fromStatus);
    assert.equal(stored.toStatus, event.toStatus);
    assert.equal(stored.createdAt.toISOString(), event.createdAt);
  }
};

test("TEST-S3-I06 / AC-AUD-01,02: every loan transition persists exactly one event; rejected transitions persist none", async () => {
  const item = await newItem("Audit lifecycle kit");
  const requestId = await newRequest(item.id);
  const expected = [[users.borrower.id, null, "PENDING"]];
  await assertHistory(requestId, expected);

  await custodian.post(`${requestPath(requestId)}/approve`).expect(200);
  expected.push([users.custodian.id, "PENDING", "APPROVED"]);
  await custodian.post(`${requestPath(requestId)}/approve`).expect(409);
  await otherBorrower.post(`${requestPath(requestId)}/return`).expect(403);
  await assertHistory(requestId, expected);

  await borrower.post(`${requestPath(requestId)}/return`).expect(200);
  expected.push([users.borrower.id, "APPROVED", "RETURN_REQUESTED"]);
  await borrower.post(`${requestPath(requestId)}/return`).expect(409);
  await assertHistory(requestId, expected);

  await custodian.post(`${requestPath(requestId)}/confirm-return`).expect(200);
  expected.push([users.custodian.id, "RETURN_REQUESTED", "RETURNED"]);
  await custodian.post(`${requestPath(requestId)}/confirm-return`).expect(409);
  await assertHistory(requestId, expected);
  assert.equal((await db.item.findUniqueOrThrow({ where: { id: item.id } })).availableQuantity, 1);
});

test("TEST-S3-I06 / AC-AUD-01,02 and BR-07: rejection records the custodian once without changing stock", async () => {
  const item = await newItem("Audit rejected kit");
  const requestId = await newRequest(item.id);
  const expected = [[users.borrower.id, null, "PENDING"]];
  const rejectPath = `${requestPath(requestId)}/reject`;

  await custodian.post(rejectPath).send({ reason: "  " }).expect(400);
  await assertHistory(requestId, expected);

  const reason = "Reserved for other work";
  const rejected = await custodian.post(rejectPath).send({ reason }).expect(200);
  assert.equal(rejected.body.request.rejectionReason, reason);
  expected.push([users.custodian.id, "PENDING", "REJECTED"]);
  await custodian.post(rejectPath).send({ reason: "Duplicate review" }).expect(409);
  await assertHistory(requestId, expected);
  assert.equal((await db.item.findUniqueOrThrow({ where: { id: item.id } })).availableQuantity, 1);
});

test("TEST-S3-I07 / AC-AUD-03,04: events are readable by the owner and custodian and have no mutation routes", async () => {
  const item = await newItem("Audit permissions kit");
  const requestId = await newRequest(item.id);
  const path = eventsPath(requestId);
  const authorized = await custodian.get(path).expect(200);
  const owner = await borrower.get(path).expect(200);
  assert.deepEqual(owner.body.events, authorized.body.events);

  const anonymous = await supertest(app).get(path).expect(401);
  const forbidden = await otherBorrower.get(path).expect(403);
  assert.equal(anonymous.body.events, undefined);
  assert.equal(forbidden.body.events, undefined);
  await custodian.get(eventsPath(randomUUID())).expect(404);

  const { id } = authorized.body.events[0];
  for (const target of [path, `${path}/${id}`]) {
    await custodian.post(target).send({ toStatus: "RETURNED" }).expect(404);
    await custodian.put(target).send({ toStatus: "RETURNED" }).expect(404);
    await custodian.patch(target).send({ toStatus: "RETURNED" }).expect(404);
    await custodian.delete(target).expect(404);
  }
  assert.deepEqual((await custodian.get(path).expect(200)).body, authorized.body);
});

test("AC-AUD-01,03: requests created before audit support can start recording from their current state", async () => {
  const item = await newItem("Audit legacy kit");
  const legacy = await db.borrowRequest.create({
    data: { borrowerId: users.borrower.id, itemId: item.id, quantity: 1, purpose: "Created before audit" },
  });
  assert.deepEqual((await borrower.get(eventsPath(legacy.id)).expect(200)).body, { events: [] });
  await otherBorrower.get(eventsPath(legacy.id)).expect(403);

  await custodian.post(`${requestPath(legacy.id)}/approve`).expect(200);
  await assertHistory(legacy.id, [[users.custodian.id, "PENDING", "APPROVED"]]);
});

test("AC-AUD-01,02: concurrent transitions produce only one approval and one stock deduction", async () => {
  const item = await newItem("Audit concurrent request kit", 2);
  const requestId = await newRequest(item.id);
  const path = `${requestPath(requestId)}/approve`;
  const responses = await Promise.all([custodian.post(path), custodian.post(path)]);

  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 409]);
  await assertHistory(requestId, [
    [users.borrower.id, null, "PENDING"],
    [users.custodian.id, "PENDING", "APPROVED"],
  ]);
  assert.equal((await db.item.findUniqueOrThrow({ where: { id: item.id } })).availableQuantity, 1);
});

test("AC-AUD-01,02: competing requests do not exceed stock or log a failed approval", async () => {
  const item = await newItem("Audit competing requests kit");
  const requests = [
    { id: await newRequest(item.id), borrower: users.borrower },
    { id: await newRequest(item.id, otherBorrower), borrower: users.other },
  ];
  const responses = await Promise.all(requests.map(({ id }) => custodian.post(`${requestPath(id)}/approve`)));

  assert.deepEqual(responses.map(({ status }) => status).sort(), [200, 409]);
  for (const [index, request] of requests.entries()) {
    const approved = responses[index].status === 200;
    const expected = [[request.borrower.id, null, "PENDING"]];
    if (approved) expected.push([users.custodian.id, "PENDING", "APPROVED"]);
    await assertHistory(request.id, expected);
    const record = await db.borrowRequest.findUniqueOrThrow({ where: { id: request.id } });
    assert.equal(record.status, approved ? "APPROVED" : "PENDING");
  }
  assert.equal((await db.item.findUniqueOrThrow({ where: { id: item.id } })).availableQuantity, 0);
});
