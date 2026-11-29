import assert from "node:assert/strict";
import { test } from "node:test";
import { buildUtilizationReport } from "../../src/domain/reports.js";

// Sprint 3 F-09 (Issue #28), BR-13. Fixed clock.
const now = new Date("2026-11-29T05:00:00.000Z");
const yesterday = new Date("2026-11-28T16:59:59.999Z");
const nextWeek = new Date("2026-12-06T16:59:59.999Z");
const req = (itemId, status, quantity, dueAt = nextWeek) => ({ itemId, status, quantity, dueAt });

test("TEST-S3-U01 / AC-RPT-01: on-loan units are APPROVED + RETURN_REQUESTED and counts are per status", () => {
  const items = [{ id: "kit", name: "Kit", totalQuantity: 10, availableQuantity: 5 }];
  const requests = [
    req("kit", "APPROVED", 3), req("kit", "RETURN_REQUESTED", 2), req("kit", "PENDING", 4),
    req("kit", "RETURNED", 1), req("kit", "REJECTED", 1),
  ];
  const [row] = buildUtilizationReport(items, requests, now).items;
  assert.equal(row.itemId, "kit");
  assert.equal(row.onLoanQuantity, 5);
  assert.equal(row.consistent, true);
  assert.deepEqual(row.requests, { PENDING: 1, APPROVED: 1, REJECTED: 1, RETURN_REQUESTED: 1, RETURNED: 1 });
});

test("TEST-S3-U02 / AC-RPT-01: a stock/loan mismatch is reported as inconsistent, not hidden", () => {
  const items = [{ id: "kit", name: "Kit", totalQuantity: 10, availableQuantity: 9 }];
  const [row] = buildUtilizationReport(items, [req("kit", "APPROVED", 3)], now).items;
  assert.equal(row.onLoanQuantity, 3);
  assert.equal(row.consistent, false);
});

test("TEST-S3-U03 / AC-RPT-02: only APPROVED loans past due count as overdue", () => {
  const items = [{ id: "kit", name: "Kit", totalQuantity: 10, availableQuantity: 4 }];
  const requests = [
    req("kit", "APPROVED", 2, yesterday), req("kit", "RETURN_REQUESTED", 2, yesterday), req("kit", "APPROVED", 2, null),
  ];
  assert.equal(buildUtilizationReport(items, requests, now).items[0].overdueCount, 1);
});

test("TEST-S3-U04 / AC-RPT-01: totals equal the sum of item rows", () => {
  const items = [
    { id: "a", name: "A", totalQuantity: 10, availableQuantity: 7 },
    { id: "b", name: "B", totalQuantity: 4, availableQuantity: 3 },
  ];
  const report = buildUtilizationReport(items, [req("a", "APPROVED", 3, yesterday), req("b", "APPROVED", 1), req("b", "PENDING", 2)], now);
  assert.deepEqual(
    { total: report.totals.totalQuantity, available: report.totals.availableQuantity, onLoan: report.totals.onLoanQuantity, overdue: report.totals.overdueCount },
    { total: 14, available: 10, onLoan: 4, overdue: 1 },
  );
  assert.equal(report.totals.requests.PENDING, 1);
  assert.equal(report.totals.requests.APPROVED, 2);
});
