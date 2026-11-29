# Sprint 2 Software Test Specification - F-07, F-08

Version 1.0 (2026-11-29), committed with the contract before implementation. Clock-dependent unit tests use a fixed `now`; integration tests use dates relative to the real Bangkok date or insert past-dated rows directly (pre-existing data).

| Test ID | AC | Level | Preconditions / input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-S2-U01 | AC-DUE-01, AC-DUE-02 | Unit (`dueDates.js`) | now = 2026-11-29T05:00Z (12:00 Bangkok) | `assertDueDateWindow` with `2026-11-29`, `2026-12-13`, `2026-11-28`, `2026-12-14`, `2026-02-30`, `29/11/2026` | First two pass; last four throw `BAD_REQUEST`. |
| TEST-S2-U02 | AC-DUE-02 | Unit | now = 2026-11-29T17:30Z (00:30 on 30 Nov Bangkok) | `bangkokToday`; `assertDueDateWindow("2026-11-29")` | `2026-11-30`; throws `BAD_REQUEST` (time-zone boundary). |
| TEST-S2-U03 | AC-DUE-01 | Unit | `2026-12-01` | `dueDateToDueAt` | `2026-12-01T16:59:59.999Z`. |
| TEST-S2-U04 | AC-DUE-03 | Unit | dueAt = 2026-12-01T16:59:59.999Z | `isOverdue` for APPROVED at dueAt and dueAt + 1 ms; PENDING/RETURN_REQUESTED/RETURNED at dueAt + 1 day; APPROVED with dueAt null | false, true; false x3; false. |
| TEST-S2-U05 | AC-RET-05 | Unit | dueAt fixed | `isReturnedLate` for RETURNED reported before/after dueAt; undated | false; true; false. |
| TEST-S2-U06 | AC-DUE-05 | Unit (service, fake DB) | PENDING request, dueAt yesterday, stock 5 | `approve` | `CONFLICT`; no item update; status PENDING. |
| TEST-S2-U07 | AC-RET-01 | Unit (service, fake DB) | APPROVED owned request, stock 4 | `returnItem` by owner | `RETURN_REQUESTED`, `returnRequestedAt` set, stock 4. |
| TEST-S2-U08 | AC-RET-02, AC-RET-03 | Unit (service, fake DB) | RETURN_REQUESTED qty 2, stock 4 | `confirmReturn` twice | First: RETURNED, stock 6, `returnConfirmedById`; second: `CONFLICT`, stock 6. |
| TEST-S2-U09 | AC-RET-03 | Unit (service, fake DB) | APPROVED / PENDING / REJECTED | `confirmReturn` | `CONFLICT`, stock unchanged. |
| TEST-S2-I01 | AC-DUE-01, AC-DUE-02 | API/DB integration | Borrower; item stock 5 | POST with dueDate today, today+14, missing, today-1, today+15, `2026-02-30` | 201, 201 (dueAt read back from DB); then 400 x4 with request count unchanged. |
| TEST-S2-I02 | AC-DUE-03, AC-DUE-04 | API/DB integration | Rows inserted directly: APPROVED dueAt yesterday (borrower A), APPROVED dueAt tomorrow, PENDING dueAt yesterday, APPROVED dueAt null | Custodian GET `/overdue`; Borrower GET `/overdue`; Borrower GET list | Custodian sees only the first; Borrower 403; borrower list shows `overdue: true` only for the first. |
| TEST-S2-I03 | AC-DUE-05 | API/DB integration | PENDING row with dueAt yesterday; stock 5 | Custodian approve | 409; stock 5; status PENDING in DB. |
| TEST-S2-I04 | AC-RET-01..04, AC-PERSIST-01 | API/DB integration | Item stock 3; borrower request qty 2 approved (stock 1) | Other borrower return; owner return; borrower confirm; custodian confirm; custodian confirm again | 403; 200 RETURN_REQUESTED stock 1; 403; 200 RETURNED stock 3 with `returnConfirmedById` in DB; 409 stock 3. |
| TEST-S2-I05 | AC-RET-05 | API/DB integration | APPROVED row dueAt yesterday | Owner return; custodian confirm; list | `returnedLate: true`; `overdue: false`. |
| TEST-S2-I06 | AC-S2-REG | API/DB integration | Sprint 1 suite (TEST-I01..I06) | Run with `dueDate` added to create bodies; TEST-I04 revised to return + confirm | All pass. |
| TEST-S2-M01 | AC-DUE-06 | Manual UI (deployed) | Borrower; item available | Open borrow dialog, inspect date picker; create; view row | min today, max today+14, default today+7; row shows กำหนดคืน. |
| TEST-S2-M02 | AC-RET-06 | Manual UI (deployed) | Approved request | Borrower แจ้งคืน; Custodian ยืนยันรับคืน | Row shows รอยืนยันการคืน then คืนแล้ว; catalogue available +qty. |
| TEST-S2-CI | AC-BUILD-01 | Build/system | Clean runner + PostgreSQL | `test-and-docker` incl. new migration | Pass. |
| TEST-S2-SMOKE | AC-OPS-01 | Live smoke | Deployed revision | `deploy/smoke_test.py` + overdue endpoint 401 without session | Pass. |

## Revision of Sprint 1 tests (planned baseline change; main acceptance pending)

| Sprint 1 test | Revision | Reason |
|---|---|---|
| TEST-I04 | After the Borrower's return the expected state becomes `RETURN_REQUESTED` with stock still 1; a Custodian confirm then gives `RETURNED` and stock 2. Ownership assertions kept. | FR-06/BR-06 v2.0 (F-08). |
| TEST-I04, TEST-I05 | Create bodies add `dueDate` (today + 7). Assertions unchanged. | FR-08 makes `dueDate` required. |
| TEST-U01..U04, unit tests for #20 | Unchanged. | Rules not affected. |

### STS v1.1 (2026-11-29) - integration with Lab 7 contract v1.1 (CR-L7-01, PR #25)

Lab 7 merged into `staging` while Sprint 2 was in review. On merging `staging` into the Sprint 2 branch:

| Lab 7 test | Revision | Reason |
|---|---|---|
| TEST-L7-U01..U02 (`requestCap.test.js`) | Inputs add `dueDate`; service gets a fixed clock. Assertions unchanged. | FR-08 makes `dueDate` required. |
| TEST-L7-I01, TEST-L7-I03 | Create bodies add `dueDate`. Assertions unchanged. | FR-08. |
| TEST-L7-I02 | Owner return now leaves stock at 6 (`RETURN_REQUESTED`); a Custodian confirm restores 10. Non-owner 403 kept. | FR-06/BR-06 v2.0 (F-08). |

Create check order after the merge: 401 -> 403 -> 400 schema -> 400 BR-08 cap -> 400 BR-09 due-date window -> 404 -> 409.
