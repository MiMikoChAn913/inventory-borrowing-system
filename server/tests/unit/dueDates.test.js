import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertDueDateWindow,
  bangkokToday,
  dueDateToDueAt,
  isOverdue,
  isReturnedLate,
} from "../../src/domain/dueDates.js";

// Sprint 2 F-07 (Issue #26), BR-09/BR-10. Fixed clock: 12:00 on 29 Nov 2026 in Bangkok.
const noonBangkok = new Date("2026-11-29T05:00:00.000Z");
const isBadRequest = (error) => error.status === 400 && error.code === "BAD_REQUEST";

test("TEST-S2-U01 / AC-DUE-01,02: due date window is today..today+14 inclusive", () => {
  assert.doesNotThrow(() => assertDueDateWindow("2026-11-29", noonBangkok)); // today
  assert.doesNotThrow(() => assertDueDateWindow("2026-12-13", noonBangkok)); // today + 14
  for (const invalid of ["2026-11-28", "2026-12-14", "2026-02-30", "29/11/2026", "", undefined]) {
    assert.throws(() => assertDueDateWindow(invalid, noonBangkok), isBadRequest, `expected 400 for ${invalid}`);
  }
});

test("TEST-S2-U02 / AC-DUE-02: 'today' is the Bangkok calendar day, not the UTC day", () => {
  const halfPastMidnightBangkok = new Date("2026-11-29T17:30:00.000Z"); // 00:30 on 30 Nov in Bangkok
  assert.equal(bangkokToday(halfPastMidnightBangkok), "2026-11-30");
  assert.throws(() => assertDueDateWindow("2026-11-29", halfPastMidnightBangkok), isBadRequest);
  assert.doesNotThrow(() => assertDueDateWindow("2026-12-14", halfPastMidnightBangkok));
});

test("TEST-S2-U03 / AC-DUE-01: due moment is the end of the Bangkok day", () => {
  assert.equal(dueDateToDueAt("2026-12-01").toISOString(), "2026-12-01T16:59:59.999Z");
});

test("TEST-S2-U04 / AC-DUE-03: only APPROVED loans past their due moment are overdue", () => {
  const dueAt = new Date("2026-12-01T16:59:59.999Z");
  const justAfter = new Date(dueAt.getTime() + 1);
  const dayAfter = new Date(dueAt.getTime() + 24 * 60 * 60 * 1000);

  assert.equal(isOverdue({ status: "APPROVED", dueAt }, dueAt), false);
  assert.equal(isOverdue({ status: "APPROVED", dueAt }, justAfter), true);
  for (const status of ["PENDING", "RETURN_REQUESTED", "RETURNED", "REJECTED"]) {
    assert.equal(isOverdue({ status, dueAt }, dayAfter), false, status);
  }
  assert.equal(isOverdue({ status: "APPROVED", dueAt: null }, dayAfter), false); // Sprint 1 row
});

test("TEST-S2-U05 / AC-RET-05: returnedLate compares the reported hand-over with the due moment", () => {
  const dueAt = new Date("2026-12-01T16:59:59.999Z");
  const onTime = { status: "RETURNED", dueAt, returnRequestedAt: new Date("2026-12-01T10:00:00.000Z") };
  const late = { status: "RETURNED", dueAt, returnRequestedAt: new Date("2026-12-02T01:00:00.000Z") };
  assert.equal(isReturnedLate(onTime), false);
  assert.equal(isReturnedLate(late), true);
  assert.equal(isReturnedLate({ status: "RETURNED", dueAt: null, returnRequestedAt: null }), false);
});
