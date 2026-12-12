import assert from "node:assert/strict";
import { test } from "node:test";
import { createBorrowService } from "../../src/borrowService.js";

// Sprint 2 F-07/F-08 (Issues #26, #27). In-memory stand-in for the Prisma client.
const fakeDb = (requests, items) => {
  const calls = { itemUpdates: 0 };
  const tx = {
    borrowRequest: {
      findUnique: async ({ where }) => {
        const request = requests.find((r) => r.id === where.id);
        if (!request) return null;
        return { ...request, item: items.find((i) => i.id === request.itemId) };
      },
      findUniqueOrThrow: async ({ where }) => requests.find((request) => request.id === where.id),
      updateMany: async ({ where, data }) => {
        const request = requests.find((entry) => entry.id === where.id && entry.status === where.status);
        if (!request) return { count: 0 };
        Object.assign(request, data);
        return { count: 1 };
      },
    },
    borrowEvent: { create: async () => {} },
    item: {
      update: async ({ where, data }) => {
        calls.itemUpdates += 1;
        const item = items.find((i) => i.id === where.id);
        if (data.availableQuantity.increment) item.availableQuantity += data.availableQuantity.increment;
        if (data.availableQuantity.decrement) item.availableQuantity -= data.availableQuantity.decrement;
        return item;
      },
    },
  };
  return { db: { ...tx, $transaction: async (fn) => fn(tx) }, calls };
};

const now = new Date("2026-11-29T05:00:00.000Z");
const owner = { id: "borrower-1", role: "BORROWER" };
const custodian = { id: "custodian-1", role: "CUSTODIAN" };
const isConflict = (error) => error.status === 409 && error.code === "CONFLICT";

test("TEST-S2-U06 / AC-DUE-05: approval is refused once the due date has passed", async () => {
  const requests = [{
    id: "req-1", borrowerId: owner.id, itemId: "item-1", quantity: 1, status: "PENDING",
    dueAt: new Date("2026-11-28T16:59:59.999Z"), // end of 28 Nov Bangkok, before now
  }];
  const items = [{ id: "item-1", availableQuantity: 5 }];
  const { db, calls } = fakeDb(requests, items);
  const service = createBorrowService(db, { now: () => now });

  await assert.rejects(service.approve(custodian, "req-1"), isConflict);
  assert.equal(requests[0].status, "PENDING");
  assert.equal(items[0].availableQuantity, 5);
  assert.equal(calls.itemUpdates, 0);
});

test("TEST-S2-U07 / AC-RET-01: owner's return report does not restore stock", async () => {
  const requests = [{ id: "req-1", borrowerId: owner.id, itemId: "item-1", quantity: 2, status: "APPROVED" }];
  const items = [{ id: "item-1", availableQuantity: 4 }];
  const { db, calls } = fakeDb(requests, items);
  const service = createBorrowService(db, { now: () => now });

  const result = await service.returnItem(owner, "req-1");
  assert.equal(result.status, "RETURN_REQUESTED");
  assert.equal(requests[0].returnRequestedAt.toISOString(), now.toISOString());
  assert.equal(items[0].availableQuantity, 4);
  assert.equal(calls.itemUpdates, 0);
});

test("TEST-S2-U08 / AC-RET-02,03: custodian confirmation restores stock exactly once", async () => {
  const requests = [{ id: "req-1", borrowerId: owner.id, itemId: "item-1", quantity: 2, status: "RETURN_REQUESTED" }];
  const items = [{ id: "item-1", availableQuantity: 4 }];
  const { db } = fakeDb(requests, items);
  const service = createBorrowService(db, { now: () => now });

  const confirmed = await service.confirmReturn(custodian, "req-1");
  assert.equal(confirmed.status, "RETURNED");
  assert.equal(requests[0].returnConfirmedById, custodian.id);
  assert.equal(requests[0].returnedAt.toISOString(), now.toISOString());
  assert.equal(items[0].availableQuantity, 6);

  await assert.rejects(service.confirmReturn(custodian, "req-1"), isConflict);
  assert.equal(items[0].availableQuantity, 6);
});

for (const status of ["APPROVED", "PENDING", "REJECTED"]) {
  test(`TEST-S2-U09 / AC-RET-03: confirming a ${status} request is a conflict and stock is unchanged`, async () => {
    const requests = [{ id: "req-1", borrowerId: owner.id, itemId: "item-1", quantity: 2, status }];
    const items = [{ id: "item-1", availableQuantity: 4 }];
    const { db, calls } = fakeDb(requests, items);
    const service = createBorrowService(db, { now: () => now });

    await assert.rejects(async () => service.confirmReturn(custodian, "req-1"), isConflict);
    assert.equal(requests[0].status, status);
    assert.equal(calls.itemUpdates, 0);
  });
}
