// Sprint 3 F-09 utilization report (contract docs/sprints/sprint-3/contract.md, BR-13).
import { isOverdue } from "./dueDates.js";

export const REQUEST_STATUSES = ["PENDING", "APPROVED", "REJECTED", "RETURN_REQUESTED", "RETURNED"];
const ON_LOAN_STATUSES = new Set(["APPROVED", "RETURN_REQUESTED"]);
const emptyCounts = () => Object.fromEntries(REQUEST_STATUSES.map((status) => [status, 0]));

export const buildUtilizationReport = (items, requests, now) => {
  const rows = new Map(
    items.map((item) => [
      item.id,
      {
        itemId: item.id,
        name: item.name,
        totalQuantity: item.totalQuantity,
        availableQuantity: item.availableQuantity,
        onLoanQuantity: 0,
        consistent: true,
        requests: emptyCounts(),
        overdueCount: 0,
      },
    ]),
  );

  for (const request of requests) {
    const row = rows.get(request.itemId);
    if (!row) continue; // request for an inactive item: outside the report scope
    row.requests[request.status] += 1;
    if (ON_LOAN_STATUSES.has(request.status)) row.onLoanQuantity += request.quantity;
    if (isOverdue(request, now)) row.overdueCount += 1;
  }

  const totals = { totalQuantity: 0, availableQuantity: 0, onLoanQuantity: 0, overdueCount: 0, requests: emptyCounts() };
  for (const row of rows.values()) {
    row.consistent = row.totalQuantity - row.availableQuantity === row.onLoanQuantity;
    totals.totalQuantity += row.totalQuantity;
    totals.availableQuantity += row.availableQuantity;
    totals.onLoanQuantity += row.onLoanQuantity;
    totals.overdueCount += row.overdueCount;
    for (const status of REQUEST_STATUSES) totals.requests[status] += row.requests[status];
  }

  return { generatedAt: now, items: [...rows.values()], totals };
};
