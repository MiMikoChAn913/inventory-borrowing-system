# Sprint 3 Software Test Specification - F-09, F-10

Version 1.0 (2026-11-29), committed with the contract before Sprint 3 code.

| Test ID | AC | Level | Preconditions / input | Action | Expected result | Status at D2 |
|---|---|---|---|---|---|---|
| TEST-S3-U01 | AC-RPT-01 | Unit (`reports.js`) | Item total 10 / available 5; requests APPROVED 3, RETURN_REQUESTED 2, PENDING 4, RETURNED 1, REJECTED 1 | `buildUtilizationReport` | onLoan 5, consistent true, counts {PENDING 1, APPROVED 1, RETURN_REQUESTED 1, RETURNED 1, REJECTED 1} | Planned -> run |
| TEST-S3-U02 | AC-RPT-01 | Unit | Item total 10 / available 9; APPROVED 3 | `buildUtilizationReport` | onLoan 3, consistent false (reported, not hidden) | Planned -> run |
| TEST-S3-U03 | AC-RPT-02 | Unit | now fixed; APPROVED due yesterday; RETURN_REQUESTED due yesterday; APPROVED undated | `buildUtilizationReport` | overdueCount 1 | Planned -> run |
| TEST-S3-U04 | AC-RPT-01 | Unit | Two items | `buildUtilizationReport` | totals equal the sum of the item rows | Planned -> run |
| TEST-S3-I01 | AC-SRCH-01, AC-SRCH-02 | API/DB integration | Items "Projector A" (active), "Laptop" with description "has projector port" (active), "Old projector" (inactive) | GET `?q=projector`, `?q=PROJECTOR`, no q | both queries return the 2 active matches only; no q returns all active | Planned -> run |
| TEST-S3-I02 | AC-SRCH-03 | API/DB integration | Borrower; anonymous | GET `?q=` 101 chars; anonymous GET `?q=x` | 400; 401 | Planned -> run |
| TEST-S3-I03 | AC-RPT-01, AC-RPT-02 | API/DB integration | Item total 10; rows APPROVED 3 (due yesterday), RETURN_REQUESTED 2; available 5 | Custodian GET report | row onLoan 5, consistent, overdueCount 1, totals include it | Planned -> run |
| TEST-S3-I04 | AC-RPT-03 | API/DB integration | Borrower; anonymous | GET report | 403 without `items`; 401 | Planned -> run |
| TEST-S3-I05 | AC-RPT-04 | API/DB integration | as I03 | GET `.csv` | `text/csv`, header + rows equal JSON | Planned |
| TEST-S3-I06 | AC-AUD-01, AC-AUD-02 | API/DB integration | Full lifecycle + a 409 approval | Count events | one per success, none for 409 | Planned |
| TEST-S3-I07 | AC-AUD-03, AC-AUD-04 | API/DB integration | Owner, other borrower, custodian | GET events; PUT/DELETE events | 200/403/200; 404 route | Planned |
| TEST-S3-M01 | AC-SRCH-01, AC-RPT-01 | Manual UI (deployed) | Seed data | Type in search; open report as Custodian | List filters; report matches catalogue numbers | Planned -> run on deploy |
| TEST-S3-M02 | AC-HARD-01 | Manual + tool | Final release | 320 px check, `pnpm audit --prod`, smoke | No blocking issue | Planned |

"Planned -> run" rows are implemented in this Sprint 3 slice and their results are recorded in `docs/sprints/sprint-3/evidence/`.
