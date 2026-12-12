# Part B - Feature Inventory

| Feature | Description | Requirements | Dependencies | Sprint |
|---|---|---|---|---|
| F-01 Authentication | Login, current user and logout with stored opaque sessions. | FR-01, NFR-01 | Seeded users | 1 |
| F-02 Inventory catalogue | List active items and their availability. | FR-02, NFR-02 | F-01 | 1 |
| F-03 Borrow request | Borrower submits and views a request. | FR-03, FR-04, BR-01, BR-05 | F-01, F-02 | 1 |
| F-04 Request review | Custodian approves/rejects pending requests and stock updates atomically. | FR-05, BR-02, BR-03, BR-04, BR-07 | F-03 | 1 |
| F-05 Return | Borrower returns their own approved item (v2.0: becomes the return report of F-08). | FR-06, BR-05, BR-06 | F-04 | 1 |
| F-06 Inventory administration | Custodian creates an item. | FR-07, BR-01, BR-04 | F-01 | 1 |
| F-07 Due dates and overdue view | Required due date on requests, overdue flag, Custodian overdue list, no approval after due date. | FR-08, FR-09, BR-09, BR-10, BR-11 | F-03, F-04 | 2 |
| F-08 Custodian return confirmation | Borrower return report (`RETURN_REQUESTED`) and Custodian confirmation that restores stock. | FR-06 v2.0, BR-06 v2.0, BR-12 | F-05 | 2 |
| F-09 Search and reporting | Catalogue search; Custodian utilization report with CSV export. | FR-10, FR-11, BR-13 | F-02, F-07, F-08 | 3 |
| F-10 Audit hardening | Append-only event history and release hardening. | FR-12, FR-13, BR-14, NFR-07 | All core features | 3 |

## Status at Deliverable 2 (2026-11-29)

| Feature | Status | Evidence |
|---|---|---|
| F-01..F-06 | Accepted (Sprint 1 `7a737a4`; Lab 6 fix #20; Lab 7 cap #23) | Sprint 1 regression suite green on the candidate |
| F-07, F-08 | Implemented and tested; in review (PR #30) | `docs/sprints/sprint-2/evidence/` |
| F-09 search + report | Implemented and tested; in review (PR #32) | `docs/sprints/sprint-3/evidence/` |
| F-09 CSV export | Planned | AC-RPT-04 |
| F-10 | Specified, planned | AC-AUD-01..04, AC-HARD-01 |

## Sprint 3 follow-up

CSV export (AC-RPT-04) and audit history (AC-AUD-01..04) are implemented and pass local integration tests. The production dependency audit, Chrome checks at 320 px and seeded HTTP smoke passed locally. Final deployed smoke and independent UAT remain open.
