# Sprint 2 Engineering Contract - F-07 Due dates and overdue view, F-08 Custodian return confirmation

## Contract identity

| Field | Value |
|---|---|
| Features | F-07 Due dates and overdue view (Issue #26); F-08 Custodian return confirmation (Issue #27) |
| Linked requirements | New: FR-08, FR-09, BR-09, BR-10, BR-11 (F-07); FR-06 v2.0, BR-06 v2.0, BR-12 (F-08). Unchanged and protected: FR-01..05, FR-07, BR-01..05, BR-07, BR-08 (Lab 7), NFR-01..06 |
| Actors | Borrower, Custodian |
| Version | 1.0 - 2026-11-29, committed before any Sprint 2 code. Later revisions are appended to the change log; earlier text is not rewritten. |
| Sprint 1 baseline | Contract v1.1 (`docs/sprints/sprint-1/inventory-borrowing.md`), accepted Sprint 1 release `7a737a4` |
| Planned baseline revision; acceptance pending | F-08 replaces Sprint 1 FR-06 / AC-BR-05 with a two-step return, as planned in `docs/sprints/plan.md` and the SRS. PR #30 review and main release are still pending at this snapshot. |

## 1 Requirements introduced or revised

| ID | Type | Statement |
|---|---|---|
| FR-08 | New (F-07) | A Borrower must give an intended return date (`dueDate`) when creating a request. The Borrower and Custodian can see it on every request. |
| FR-09 | New (F-07) | A Custodian can list all overdue loans. Every request shown to a user states whether it is overdue and, once returned, whether it was returned late. |
| BR-09 | New (F-07) | `dueDate` is a calendar date `YYYY-MM-DD` in Asia/Bangkok (UTC+7), from **today to today + 14 days inclusive**. Missing, malformed, impossible (e.g. `2026-02-30`), past, or later than today + 14 -> 400 and nothing stored. The due moment is the end of that day: `dueAt = <dueDate>T23:59:59.999+07:00`. |
| BR-10 | New (F-07) | A request is **overdue** when status is `APPROVED` and `dueAt < now`. `PENDING`, `REJECTED`, `RETURN_REQUESTED` and `RETURNED` requests are never overdue. Requests stored before Sprint 2 have `dueAt = null` and are never overdue. |
| BR-11 | New (F-07, cross-feature with F-04) | A Custodian cannot approve a `PENDING` request whose due date has already passed (`dueAt < now`): 409, stock unchanged, status stays `PENDING` (it may still be rejected). Requests with `dueAt = null` follow the Sprint 1 approval rule unchanged. |
| FR-06 v2.0 | Revised (F-08) | A Borrower reports the return of their own `APPROVED` request; a Custodian then confirms that the item was received, which restores stock. *(v1.0: Borrower returns and stock is restored immediately.)* |
| BR-06 v2.0 | Revised (F-08) | Only an `APPROVED` request can be reported as returned (-> `RETURN_REQUESTED`, no stock change). Only a `RETURN_REQUESTED` request can be confirmed (-> `RETURNED`, stock restored by the stored quantity). Stock is restored exactly once. *(v1.0: only `APPROVED` can be returned, once.)* |
| BR-12 | New (F-08) | Only the Custodian role can confirm a return. The ownership-first check of Issue #20 still applies to the Borrower's return report. |
| returnedLate | Derived (F-07 x F-08) | For a `RETURNED` request with a due date: `returnedLate = returnRequestedAt > dueAt` (the Borrower's reported hand-over time is the actual return date; the Custodian's confirmation time is stored separately as `returnedAt`). Otherwise `false`. |

## 2 Feature SDS and workflow

### 2.1 State machine (Sprint 2)

```
PENDING --approve (Custodian, stock>=qty, dueAt>=now)--> APPROVED --return (owning Borrower)--> RETURN_REQUESTED --confirm-return (Custodian)--> RETURNED
   |                                                         |
   +--reject (Custodian, reason)--> REJECTED                 +-- shown as overdue while dueAt < now
```

Stock is decremented only by `approve` and incremented only by `confirm-return`, each inside one database transaction that also changes the request state.

### 2.2 Normal workflow

1. Borrower opens the borrow dialog, chooses quantity, purpose and a due date (default today + 7, picker limited to today..today + 14).
2. Server validates input and BR-09, stores `PENDING` with `dueAt`. Stock unchanged.
3. Custodian approves; server checks BR-02 and BR-11 in the transaction, decrements stock, stores `APPROVED`.
4. If the due date passes, the request shows the overdue badge for the Borrower and appears in the Custodian's overdue list.
5. Borrower presses "แจ้งคืนอุปกรณ์": server checks ownership (403) then state (409), stores `RETURN_REQUESTED` and `returnRequestedAt`. Stock unchanged.
6. Custodian presses "ยืนยันรับคืน": in one transaction the server checks the state, increments stock by the stored quantity and stores `RETURNED`, `returnedAt` and `returnConfirmedById`.

### 2.3 Module responsibilities

| Module | Change |
|---|---|
| `server/src/domain/dueDates.js` (new) | Pure functions: `bangkokToday(now)`, `assertDueDateWindow(dueDate, now)`, `dueDateToDueAt(dueDate)`, `isOverdue(request, now)`, `isReturnedLate(request)`. No I/O, unit-testable with a fixed clock. |
| `server/src/domain/borrowRules.js` | Add `assertReturnRequested(status)` and `assertNotPastDue(dueAt, now)`. Existing rules unchanged. |
| `server/src/borrowService.js` | `create` stores `dueAt`; `approve` adds BR-11; `returnItem` becomes the return report (no stock change); new `confirmReturn`; new `listOverdue`; responses decorated with `overdue` / `returnedLate`. Accepts an injectable clock `createBorrowService(db, { now })`. |
| `server/src/app.js` | `requestSchema.dueDate`; new routes `GET /api/borrow-requests/overdue`, `POST /api/borrow-requests/:id/confirm-return`. `createApp(db, { now })` passes the clock through. |
| `server/prisma` | Migration `20261129000000_sprint2_due_return_confirmation`. |
| `client/src` | Due date field, due date and overdue badge on request rows, `RETURN_REQUESTED` label, Custodian confirm button and overdue panel. |
| Auth, sessions, items API | **No change.** |

## 3 UI, API and data definitions

### 3.1 API

| Method and path | Role | Request | Success | Errors (in check order) |
|---|---|---|---|---|
| `POST /api/borrow-requests` (changed) | Borrower | `{ itemId: uuid, quantity: int, purpose: string(3..500), dueDate: "YYYY-MM-DD" }` | 201 `{ request }`, `status: PENDING`, `dueAt` set, `overdue: false` | 401 no session; 403 Custodian; 400 `VALIDATION_ERROR` (missing/malformed fields incl. `dueDate` not matching `^\d{4}-\d{2}-\d{2}$`); 400 `BAD_REQUEST` (Lab 7 cap, then BR-09 impossible/past/>14 days); 404 inactive item; 409 stock |
| `GET /api/borrow-requests` (changed) | Both | - | 200 `{ requests }`, each with `dueAt`, `returnRequestedAt`, `returnedAt`, `overdue`, `returnedLate`; Borrower sees only own (BR-05) | 401 |
| `GET /api/borrow-requests/overdue` (new) | Custodian | - | 200 `{ requests }` with only overdue requests, oldest `dueAt` first | 401; 403 Borrower |
| `POST /api/borrow-requests/:id/approve` (changed) | Custodian | - | 200 `APPROVED` | 401; 403; 404; 409 not `PENDING`; 409 due date passed (BR-11); 409 stock |
| `POST /api/borrow-requests/:id/return` (changed) | Borrower | - | 200 `{ request }` `RETURN_REQUESTED`, `returnRequestedAt` set, stock unchanged | 401; 403 Custodian; 404; 403 not owner (any state, #20); 409 not `APPROVED` |
| `POST /api/borrow-requests/:id/confirm-return` (new) | Custodian | - | 200 `{ request }` `RETURNED`, `returnedAt`, `returnConfirmedBy`, stock + quantity | 401; 403 Borrower; 404; 409 not `RETURN_REQUESTED` |

Error body format is unchanged: `{ error: { code, message } }`.

### 3.2 Data (PostgreSQL via Prisma)

| Object | Change |
|---|---|
| `BorrowStatus` enum | Add `RETURN_REQUESTED`. |
| `BorrowRequest.dueAt` | `TIMESTAMP(3) NULL`. Nullable so that Sprint 1 rows remain valid; required by the API for new requests. |
| `BorrowRequest.returnRequestedAt` | `TIMESTAMP(3) NULL` - time of the Borrower's report. |
| `BorrowRequest.returnConfirmedById` | `TEXT NULL`, FK -> `User.id`, `ON DELETE SET NULL`. |
| `BorrowRequest.returnedAt` | Existing column; from Sprint 2 it is the Custodian confirmation time. |
| Index | `BorrowRequest(status, dueAt)` for the overdue query. |
| Historical data | No backfill. Sprint 1 `APPROVED` rows (no `dueAt`) can be reported and confirmed under BR-06 v2.0 and are never overdue. Sprint 1 `RETURNED` rows are unchanged. |

### 3.3 UI

| Screen element | Behavior |
|---|---|
| Borrow dialog | New "กำหนดคืน" date input, `min` = today, `max` = today + 14, default today + 7, required. Server remains authoritative. |
| Request row | Shows "กำหนดคืน <date>" when present; red badge "เกินกำหนด" when `overdue`; "คืนช้า" when `returnedLate`; status label `RETURN_REQUESTED` = "รอยืนยันการคืน". |
| Borrower actions | "แจ้งคืนอุปกรณ์" on `APPROVED` (unchanged label; now creates a return report). |
| Custodian actions | "ยืนยันรับคืน" on `RETURN_REQUESTED`. |
| Custodian dashboard | Stat card "เกินกำหนด" and an "รายการเกินกำหนด" panel listing borrower, item, quantity and due date from `/overdue`. |

## 4 Validation, errors, boundaries and permissions

| Case | Expected |
|---|---|
| `dueDate` = today (Bangkok) | Accepted (lower boundary). |
| `dueDate` = today - 1 | 400 `BAD_REQUEST`, nothing stored. |
| `dueDate` = today + 14 | Accepted (upper boundary). |
| `dueDate` = today + 15 | 400 `BAD_REQUEST`, nothing stored. |
| `dueDate` missing, `"29/11/2026"`, `"2026-13-01"`, `"2026-02-30"` | 400, nothing stored. |
| Time zone: now = 2026-11-29T17:30Z (00:30 on 30 Nov in Bangkok) | Today is `2026-11-30`; `2026-11-29` is rejected as past. |
| `dueAt` = 23:59:59.999 +07:00 on the due date; now = 1 ms later | An `APPROVED` loan is overdue. |
| Now is exactly `dueAt` | Not overdue: the comparison is strictly `dueAt < now`. |
| Approve with passed due date | 409, stock and status unchanged. |
| Borrower calls `confirm-return` | 403, nothing changes. |
| Confirm a request that is `APPROVED`, `PENDING`, `REJECTED` or `RETURNED` | 409, stock unchanged (no double restore). |
| Second `return` on `RETURN_REQUESTED` | 409. |
| Non-owner `return` in any state | 403 (Issue #20 unchanged). |
| Borrower calls `/overdue` | 403, no data. |

## 5 Acceptance criteria

| ID | Feature | Observable expected outcome |
|---|---|---|
| AC-DUE-01 | F-07 | A Borrower creating a request with a `dueDate` from today to today + 14 receives 201 with `dueAt` = end of that Bangkok day, and the value is read back from the database. |
| AC-DUE-02 | F-07 | A missing, malformed, impossible, past (today - 1) or too-late (today + 15) `dueDate` is rejected with 400 and no request is stored. |
| AC-DUE-03 | F-07 | An `APPROVED` request whose `dueAt` is before now is reported with `overdue: true`; a `PENDING`, `RETURN_REQUESTED`, `RETURNED` or undated request is `overdue: false`. |
| AC-DUE-04 | F-07 | A Custodian `GET /overdue` returns exactly the overdue requests of all borrowers, oldest due first; a Borrower gets 403. |
| AC-DUE-05 | F-07 x F-04 | Approving a `PENDING` request whose due date has passed returns 409; stock and status are unchanged. |
| AC-DUE-06 | F-07 | The borrow dialog limits the date picker to today..today + 14 and request rows show the due date and the overdue badge. |
| AC-RET-01 | F-08 | The owning Borrower's return of an `APPROVED` request gives 200 `RETURN_REQUESTED` with `returnRequestedAt`; stock does not change. |
| AC-RET-02 | F-08 | A Custodian confirm on `RETURN_REQUESTED` gives 200 `RETURNED`, stores `returnedAt` and the confirming Custodian, and restores stock by the stored quantity in the same transaction. |
| AC-RET-03 | F-08 | Confirm on any other state returns 409 and stock is restored exactly once (second confirm is 409). |
| AC-RET-04 | F-08 | A Borrower calling `confirm-return` gets 403; a non-owner Borrower `return` still gets 403 in every state (Issue #20). |
| AC-RET-05 | F-08 x F-07 | A request reported after its due date is `returnedLate: true` once confirmed; one reported on time is `false`. |
| AC-RET-06 | F-08 | The Custodian sees "รอยืนยันการคืน" and a "ยืนยันรับคืน" button; after confirming, the item's available quantity in the catalogue increases. |
| AC-S2-REG | Both | Sprint 1 AC-AUTH-01..04, AC-INV-01..02, AC-BR-01..04, AC-BR-06 and AC-PERSIST-01 still pass. In this feature contract AC-BR-05 is superseded by AC-RET-01..04; release acceptance is pending. |

## 6 Software Test Specification

See `docs/sprints/sprint-2/sts.md` (same version).

## 7 Definition of Done (Sprint 2)

- Contract and STS v1.0 committed before implementation; RED tests committed and shown failing on the pre-implementation code.
- All AC-DUE and AC-RET criteria implemented; unit and PostgreSQL integration tests pass on the release commit; Sprint 1 regression suite passes (with the documented AC-BR-05 revision).
- Migration applies to the Sprint 1 database without data loss (`prisma migrate deploy` in CI and on Cloud SQL).
- Client build passes; manual UI checks TEST-S2-M01/M02 recorded with the deployed revision.
- Issues #26/#27 linked to a feature branch and a teammate-reviewed PR into `staging`; CI `test-and-docker` green; release PR `staging` -> `main` reviewed; deployed by the Lab 5 pipeline and smoke-tested.
- SRS, feature inventory, System-Level SDS and traceability matrix updated; failed/skipped tests disclosed.

## Change log

| Version | Date | Change | Reviewed |
|---|---|---|---|
| 1.0 | 2026-11-29 | Initial Sprint 2 contract for F-07 and F-08, before code | PENDING - PR #30 is open at the preparation snapshot |
