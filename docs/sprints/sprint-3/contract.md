# Sprint 3 Engineering Contract - F-09 Search and utilization report, F-10 Audit history and hardening

## Contract identity

| Field | Value |
|---|---|
| Features | F-09 Catalogue search and utilization report (Issue #28); F-10 Audit history and release hardening (Issue #29) |
| Linked requirements | F-09: FR-10, FR-11, BR-13, NFR-01. F-10: FR-12, FR-13, BR-14, NFR-01, NFR-05, NFR-07 |
| Actors | Borrower, Custodian |
| Depends on | Sprint 2 contract v1.0 (statuses incl. `RETURN_REQUESTED`, `dueAt`, overdue rule BR-10) |
| Version | 1.1 - 2026-12-12. Version 1.0 was committed before Sprint 3 implementation. |
| Status at Deliverable 2 | F-09 search + report: implemented and tested (CSV export: planned). F-10: specified, planned. |

## 1 Requirements

| ID | Feature | Statement |
|---|---|---|
| FR-10 | F-09 | An authenticated user can search active catalogue items by a text query matched case-insensitively against name or description. |
| FR-11 | F-09 | A Custodian can view a utilization report per active item: total, available and on-loan units, number of requests in each status, overdue loans; plus totals across items. A Custodian can download the same per-item report as CSV. |
| BR-13 | F-09 | On-loan units of an item = sum of `quantity` over its `APPROVED` and `RETURN_REQUESTED` requests. The report also states `consistent = (total - available == onLoan)`; an inconsistency is reported, not hidden. Overdue loans use BR-10. Only the Custodian can read the report (Borrower 403). |
| FR-12 | F-10 | Every request state transition (create, approve, reject, return report, return confirmation) appends a `BorrowEvent` (request, actor, from-status, to-status, time) in the same transaction as the change. |
| FR-13 | F-10 | A Custodian can read the event history of any request; a Borrower can read the history of their own request only. |
| BR-14 | F-10 | Events are append-only: no API updates or deletes them. A failed transition writes no event. |
| NFR-07 | F-10 | Release hardening: no high/critical `pnpm audit` findings in production dependencies; core screens usable at 320 px; final smoke and UAT re-tests pass on the final release. |

## 2 Feature SDS and workflow

### F-09 Search

1. User types in the catalogue search box (debounced 300 ms); client calls `GET /api/items?q=<text>`.
2. Server trims `q`; empty/absent -> all active items (Sprint 1 behavior); 1..100 chars -> `contains` filter, `mode: insensitive`, OR over `name` and `description`; > 100 chars -> 400.
3. Result keeps the Sprint 1 order (name ascending) and shape `{ items }`.

### F-09 Utilization report

1. Custodian opens the dashboard; client calls `GET /api/reports/utilization`.
2. Server loads active items and their requests, computes the report with the pure function `buildUtilizationReport(items, requests, now)` in `server/src/domain/reports.js`, and returns it.
3. Client shows a table (item, total, available, on loan, pending, overdue) and totals.
4. The Custodian can download the same per-item report as a UTF-8 CSV. The export includes all status counts and treats formula-like item names as text.

### F-10 Audit

`BorrowEvent { id, requestId FK, actorId FK, fromStatus BorrowStatus?, toStatus BorrowStatus, createdAt, sequence }`, index `(requestId, createdAt, sequence)`. The sequence breaks timestamp ties. Each change and its event run in one transaction. Requests created before the migration start with an empty history and record subsequent transitions from their existing state. Custodians can read any history. Borrowers receive 403 for another borrower's request.

### Module responsibilities

| Module | F-09 change | F-10 change |
|---|---|---|
| `server/src/app.js` | `itemQuerySchema`; `GET /api/items` accepts `q`; `GET /api/reports/utilization` and `GET /api/reports/utilization.csv` (Custodian) | `GET /api/borrow-requests/:id/events` |
| `server/src/domain/reports.js` (new) | `buildUtilizationReport` and CSV serialization | - |
| `server/src/borrowService.js` | none | append events in transactions |
| `server/prisma` | none (no migration) | `BorrowEvent` migration |
| `client/src` | Search box and Custodian report table with CSV download | Expandable history on request rows |
| Auth, sessions | no change | no change |

## 3 API and data definitions

| Method and path | Role | Input | Success | Errors |
|---|---|---|---|---|
| `GET /api/items?q=` | Both | `q` optional string, trimmed, max 100 | 200 `{ items }` filtered | 401; 400 `VALIDATION_ERROR` if `q` > 100 chars |
| `GET /api/reports/utilization` | Custodian | - | 200 `{ generatedAt, items: [{ itemId, name, totalQuantity, availableQuantity, onLoanQuantity, consistent, requests: { PENDING, APPROVED, REJECTED, RETURN_REQUESTED, RETURNED }, overdueCount }], totals: { totalQuantity, availableQuantity, onLoanQuantity, overdueCount, requests } }` | 401; 403 Borrower |
| `GET /api/reports/utilization.csv` | Custodian | - | 200 `text/csv` with the same per-item columns | 401; 403 |
| `GET /api/borrow-requests/:id/events` | Both | - | 200 `{ events }` oldest first, including actor display name | 401; 404; 403 non-owner Borrower |

## 4 Acceptance criteria

| ID | Feature | Observable expected outcome | Verification status |
|---|---|---|---|
| AC-SRCH-01 | F-09 | `q=projector` and `q=PROJECTOR` both return an item whose name contains "Projector"; `q` matching only a description also returns that item. | Implemented, tested |
| AC-SRCH-02 | F-09 | Inactive items never appear in results; no `q` returns all active items (Sprint 1 unchanged). | Implemented, tested |
| AC-SRCH-03 | F-09 | `q` of 101 characters -> 400; unauthenticated -> 401. | Implemented, tested |
| AC-RPT-01 | F-09 | For an item with total 10, an `APPROVED` request of 3 and a `RETURN_REQUESTED` request of 2, the report shows onLoan 5, available 5, `consistent: true`, and request counts per status. | Implemented, tested |
| AC-RPT-02 | F-09 | An `APPROVED` loan past its due date counts in `overdueCount`; a `RETURN_REQUESTED` one does not (BR-10). | Implemented, tested |
| AC-RPT-03 | F-09 | A Borrower calling the report gets 403 and no data; unauthenticated gets 401. | Implemented, tested |
| AC-RPT-04 | F-09 | Custodian can download the report as CSV with the same values. | Pass (local PostgreSQL 16) |
| AC-AUD-01 | F-10 | Each successful transition creates exactly one event with actor and from/to status, in the same transaction. | Pass (local PostgreSQL 16) |
| AC-AUD-02 | F-10 | A failed transition (e.g. 409 approval) creates no event. | Pass (local PostgreSQL 16) |
| AC-AUD-03 | F-10 | Custodian reads any history; owner Borrower reads own; other Borrower 403. | Pass (local PostgreSQL 16) |
| AC-AUD-04 | F-10 | No route updates or deletes events. | Pass (local PostgreSQL 16) |
| AC-HARD-01 | F-10 | `pnpm audit --prod` has no high/critical finding; 320 px screens usable; final smoke passes. | Pass locally. Deployed smoke and independent UAT remain pending. |

## 5 Software Test Specification

See `docs/sprints/sprint-3/sts.md`.

## 6 Definition of Done (Sprint 3)

Same product Definition of Done as Sprints 1-2 (contract before code, RED/GREEN evidence, unit + PostgreSQL integration tests, teammate-reviewed PR into `staging`, reviewed release to `main`, Lab 5 deployment and smoke), plus: UAT re-tests of Lab 6 findings, final regression of Sprint 1-3 AC on the final release, and the final video.

## Change log

| Version | Date | Change | Reviewed |
|---|---|---|---|
| 1.0 | 2026-11-29 | Initial Sprint 3 contract; F-09 search + report selected as the Deliverable 2 Sprint 3 progress slice | Teammate review on the Sprint 3 PR |
| 1.1 | 2026-12-12 | Document the implemented CSV download and audit history, including event ordering and legacy requests | Pending |

Note: Issue #28/#29 text numbered the rules BR-11/BR-12 before Sprint 2 used those IDs; this contract renumbers them BR-13/BR-14.
