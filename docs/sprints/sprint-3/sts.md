# Sprint 3 Software Test Specification - F-09, F-10

Version 1.1 (2026-12-12). Version 1.0 was committed with the contract before Sprint 3 implementation.

| Test ID | AC | Level | Preconditions / input | Action | Expected result | Verification status |
|---|---|---|---|---|---|---|
| TEST-S3-U01 | AC-RPT-01 | Unit (`reports.js`) | Item total 10 / available 5; requests APPROVED 3, RETURN_REQUESTED 2, PENDING 4, RETURNED 1, REJECTED 1 | `buildUtilizationReport` | onLoan 5, consistent true, counts {PENDING 1, APPROVED 1, RETURN_REQUESTED 1, RETURNED 1, REJECTED 1} | Planned -> run |
| TEST-S3-U02 | AC-RPT-01 | Unit | Item total 10 / available 9; APPROVED 3 | `buildUtilizationReport` | onLoan 3, consistent false (reported, not hidden) | Planned -> run |
| TEST-S3-U03 | AC-RPT-02 | Unit | now fixed; APPROVED due yesterday; RETURN_REQUESTED due yesterday; APPROVED undated | `buildUtilizationReport` | overdueCount 1 | Planned -> run |
| TEST-S3-U04 | AC-RPT-01 | Unit | Two items | `buildUtilizationReport` | totals equal the sum of the item rows | Planned -> run |
| TEST-S3-I01 | AC-SRCH-01, AC-SRCH-02 | API/DB integration | Items "Projector A" (active), "Laptop" with description "has projector port" (active), "Old projector" (inactive) | GET `?q=projector`, `?q=PROJECTOR`, no q | both queries return the 2 active matches only; no q returns all active | Planned -> run |
| TEST-S3-I02 | AC-SRCH-03 | API/DB integration | Borrower; anonymous | GET `?q=` 101 chars; anonymous GET `?q=x` | 400; 401 | Planned -> run |
| TEST-S3-I03 | AC-RPT-01, AC-RPT-02 | API/DB integration | Item total 10; rows APPROVED 3 (due yesterday), RETURN_REQUESTED 2; available 5 | Custodian GET report | row onLoan 5, consistent, overdueCount 1, totals include it | Planned -> run |
| TEST-S3-I04 | AC-RPT-03 | API/DB integration | Borrower; anonymous | GET report | 403 without `items`; 401 | Planned -> run |
| TEST-S3-I05 | AC-RPT-04 | API/DB integration | Custodian, Borrower, anonymous and UTF-8 item names | GET `.csv` | Custodian receives per-item CSV matching JSON. Borrower and anonymous receive 403 and 401. | Pass (local PostgreSQL 16) in `csv.test.js` |
| TEST-S3-I06 | AC-AUD-01, AC-AUD-02 | API/DB integration | Full lifecycle, invalid/repeated transitions and competing approvals | Read persisted events and stock | One event per success. Failed transitions leave no event. Stock changes once. | Pass (local PostgreSQL 16) in `audit.test.js` |
| TEST-S3-I07 | AC-AUD-03, AC-AUD-04 | API/DB integration | Owner, other Borrower, Custodian and anonymous | Read history and check unsupported mutation methods | Owner and Custodian receive 200. Other Borrower and anonymous receive 403 and 401. Mutation routes return 404. | Pass (local PostgreSQL 16) in `audit.test.js` |
| TEST-S3-M01 | AC-SRCH-01, AC-RPT-01 | Manual UI (deployed) | Seed data | Type in search; open report as Custodian | List filters; report matches catalogue numbers | Planned -> run on deploy |
| TEST-S3-M02 | AC-HARD-01 | Manual + tool | Final release | 320 px check, `pnpm audit --prod`, smoke | No blocking issue | Pass locally. Deployed smoke and independent UAT remain pending. |

The CSV download and Borrower/Custodian history were also checked in Chrome at 320 px against the local production build and PostgreSQL 18. The browser flow covered submission, approval, return reporting and return confirmation. A focused Chrome check covered logout with a notice visible, wrapping a 120-character catalogue name and retaining the latest request state when an older load finished later.

The follow-up suite passed 29 unit and 28 integration tests on PostgreSQL 16, including a report snapshot check during concurrent changes. `pnpm audit --prod` reported zero advisories after the dependency updates. The required Sprint 3 HTTP smoke passed against a seeded local app with both roles and a synthetic request containing a recorded event.

"Planned -> run" rows are implemented in this Sprint 3 slice and their results are recorded in `docs/sprints/sprint-3/evidence/`.
