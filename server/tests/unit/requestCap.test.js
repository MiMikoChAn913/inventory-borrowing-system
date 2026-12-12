import assert from "node:assert/strict";
import test from "node:test";
import { createBorrowService } from "../../src/borrowService.js";
import { assertAvailableQuantity } from "../../src/domain/borrowRules.js";

// CR-L7-01 / Issue #23 (contract v1.1): a new borrow request may contain at most 3 units.
// The database is stubbed so these tests exercise the real service create path only.
const stubDb = (availableQuantity) => {
  const stored = [];
  const tx = {
    item: {
      findUnique: async () => ({ id: "item-1", active: true, availableQuantity }),
    },
    borrowRequest: {
      create: async ({ data }) => {
        stored.push(data);
        return { id: `req-${stored.length}`, status: "PENDING", ...data };
      },
    },
  };
  return { stored, $transaction: async (fn) => fn(tx) };
};

const borrower = { id: "borrower-1", role: "BORROWER" };
// Sprint 2 revision (FR-08): create requires a dueDate; a fixed clock keeps it inside the window.
const now = () => new Date("2026-11-29T05:00:00.000Z");
const input = (quantity) => ({ itemId: "item-1", quantity, purpose: "Lab 7 cap boundary", dueDate: "2026-12-06" });

test("TEST-L7-U01 / AC-L7-01: stock 10, quantity 3 is accepted (upper boundary)", async () => {
  const db = stubDb(10);
  const request = await createBorrowService(db, { now }).create(borrower, input(3));
  assert.equal(request.status, "PENDING");
  assert.equal(request.quantity, 3);
  assert.equal(db.stored.length, 1);
});

test("TEST-L7-U01 / AC-L7-02: stock 10, quantity 4 is rejected with BAD_REQUEST and nothing is stored", async () => {
  const db = stubDb(10);
  await assert.rejects(
    createBorrowService(db, { now }).create(borrower, input(4)),
    (error) => error.code === "BAD_REQUEST",
  );
  assert.equal(db.stored.length, 0);
});

test("TEST-L7-U02 / AC-L7-03: stock 2, quantity 3 is still a CONFLICT and nothing is stored", async () => {
  const db = stubDb(2);
  await assert.rejects(
    createBorrowService(db, { now }).create(borrower, input(3)),
    (error) => error.code === "CONFLICT",
  );
  assert.equal(db.stored.length, 0);
});

test("TEST-L7-U03 / AC-L7-04: approval availability check does not apply the creation cap", () => {
  assert.doesNotThrow(() => assertAvailableQuantity(10, 4));
});
