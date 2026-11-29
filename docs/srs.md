# Part A - Software Requirements Specification

## Stakeholder problem and context

The equipment custodian currently cannot see all borrowing activity and stock availability in one reliable place. Borrowers need a clear way to request equipment and track decisions, while custodians need to review requests without allowing stock to become negative.

## Actors and responsibilities

| Actor | Responsibilities |
|---|---|
| Borrower | Sign in, search and view inventory, request an available quantity (1-3 units per new request, v1.1) with a due date (v2.0), view only their own requests and overdue status, and report the return of their own approved items. |
| Custodian | Sign in, add inventory, view all requests, approve or reject pending requests, confirm returns, view overdue loans and the utilization report. |

## Product scope

Sprint 1 covers authenticated inventory browsing and a complete request lifecycle: pending, approved/rejected and returned. It includes persistent storage, backend authorization and meaningful automated verification. Sprint 2 adds due dates, overdue tracking and Custodian-confirmed returns. Sprint 3 adds catalogue search, a utilization report and audit history with release hardening.

Explicit exclusions for the product are self-registration, password recovery, item images/uploads, reservations by future start date, overdue fines, notifications and destructive inventory deletion.

## Functional requirements

| ID | Requirement |
|---|---|
| FR-01 | A seeded user can log in, retrieve their current identity and log out. |
| FR-02 | An authenticated user can list active items and see total and available quantities. |
| FR-03 | *(v1.1, CR-L7-01 / Issue #23)* A Borrower can submit a new request for 1, 2 or 3 units, not exceeding the currently available quantity, with a purpose. Submission does not allocate stock. *(v1.0: "a request for a positive available quantity with a purpose".)* |
| FR-04 | A Borrower can see their own requests and their current states. |
| FR-05 | A Custodian can view all requests and approve or reject a pending request. |
| FR-06 | *(v2.0, Sprint 2 F-08)* A Borrower can report the return of their own approved request; a Custodian confirms receipt, which restores available stock. *(v1.0: "A Borrower can return their own approved request, restoring available stock.")* |
| FR-07 | A Custodian can add a new inventory item with a positive initial quantity. |
| FR-08 | *(Sprint 2 F-07)* A Borrower must give an intended return date when creating a request; both roles can see it. |
| FR-09 | *(Sprint 2 F-07)* A Custodian can list all overdue loans; every request states whether it is overdue and, once returned, whether it was returned late. |
| FR-10 | *(Sprint 3 F-09)* An authenticated user can search active items by text in name or description. |
| FR-11 | *(Sprint 3 F-09)* A Custodian can view (and, planned, download as CSV) a utilization report per item. |
| FR-12 | *(Sprint 3 F-10, planned)* Every request state transition appends an audit event in the same transaction. |
| FR-13 | *(Sprint 3 F-10, planned)* A Custodian can read any request's event history; a Borrower only their own. |

## Business rules

| ID | Rule |
|---|---|
| BR-01 | Request and inventory quantities are positive whole numbers. |
| BR-02 | Approval is rejected if the requested quantity exceeds current available stock; stock never becomes negative. |
| BR-03 | Only a `PENDING` request can be approved or rejected. |
| BR-04 | Only the Custodian role may create inventory or review requests. |
| BR-05 | A Borrower can view and return only their own requests. |
| BR-06 | *(v2.0)* Only an `APPROVED` request can be reported returned (-> `RETURN_REQUESTED`, no stock change); only a `RETURN_REQUESTED` request can be confirmed (-> `RETURNED`, stock restored once). *(v1.0: only `APPROVED` can be returned, once.)* |
| BR-07 | Rejection requires a recorded reason. |
| BR-08 | *(new in v1.1, CR-L7-01)* A newly created borrow request may contain at most 3 units. A larger quantity is rejected with HTTP 400 and creates no request and no stock change. The cap applies only at creation: requests created before v1.1 keep their stored quantity and can still be approved (if stock allows) and returned. It is a per-request cap, not a per-user total, and does not apply to inventory quantities (BR-01). |
| BR-09 | *(Sprint 2)* A due date is a Bangkok calendar date from today to today + 14 inclusive; the due moment is 23:59:59.999 +07:00 that day. Otherwise 400 and nothing stored. |
| BR-10 | *(Sprint 2)* A request is overdue only when `APPROVED` and its due moment is before now. Requests without a due date (pre-Sprint 2) are never overdue. |
| BR-11 | *(Sprint 2)* A `PENDING` request whose due moment has passed cannot be approved (409, stock unchanged). |
| BR-12 | *(Sprint 2)* Only a Custodian can confirm a return; the ownership-first check (Issue #20) still applies to the Borrower's report. |
| BR-13 | *(Sprint 3)* On-loan units = sum of `APPROVED` + `RETURN_REQUESTED` quantities; the report flags any mismatch with total - available. The report is Custodian-only. |
| BR-14 | *(Sprint 3, planned)* Audit events are append-only; a failed transition writes no event. |

## Non-functional requirements

| ID | Measurable target | Verification |
|---|---|---|
| NFR-01 Security | Unauthenticated protected API requests return 401; forbidden role operations return 403 without private data. | API integration tests. |
| NFR-02 Persistence | Items and requests remain after application restart and redeploy. | PostgreSQL integration test and Lab 5 before/after evidence. |
| NFR-03 Reproducibility | A clean clone builds from the committed lockfile and documented environment variables. | CI install, build and Docker build. |
| NFR-04 Availability | `/api/health` and database-aware `/api/ready` return 200 when healthy. | CI/live smoke test. |
| NFR-05 Usability | Core screens work from 320 px to desktop width with labelled controls and visible states. | Responsive browser inspection. |
| NFR-06 Delivery safety | Every relevant PR runs automated tests and a production Docker build before merge. | Required GitHub Actions check. |
| NFR-07 Release hardening | No high/critical production dependency advisories; final smoke and UAT re-tests pass on the final release. | `pnpm audit --prod`, smoke, UAT re-test (planned Sprint 3). |

## Change history

| Version | Date | Change | Source |
|---|---|---|---|
| 1.0 | 2026-11-10 | Sprint 1 baseline | Sprint 1 release |
| 1.1 | 2026-11-29 | FR-03 revised; BR-08 added (3-unit cap on new requests) | CR-L7-01, Issue #23 |
| 2.0 | 2026-11-29 | FR-06, BR-06 revised (two-step return); FR-08, FR-09, BR-09..BR-12 added | Sprint 2, Issues #26/#27 (planned in three-sprint plan) |
| 2.1 | 2026-11-29 | FR-10..FR-13, BR-13, BR-14, NFR-07 added | Sprint 3 contract, Issues #28/#29 |

## Assumptions and decisions

- Every physical item type is tracked by quantity rather than individual asset serial number in Sprint 1.
- Approval, not request creation, is the authoritative stock allocation point.
- A borrower reported a return directly in Sprint 1. From Sprint 2 the Custodian confirms receipt before stock is restored (FR-06 v2.0).
- Overdue is derived, not stored, so it is always consistent with the current time and due date.
- Accounts are seeded; public self-registration is intentionally excluded.
- PostgreSQL is the durable source of truth. Containers contain no required runtime data.
