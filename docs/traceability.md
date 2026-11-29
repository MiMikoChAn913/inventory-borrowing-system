# Part D - Requirements Traceability (v2.1, Deliverable 2 checkpoint 2026-11-29)

Results are from the candidate commit `766f8c4` (branch `feature/28-search-utilization`, contains Sprint 1, Lab 6 #20, Lab 7 #23, Sprint 2 and the Sprint 3 slice), run locally on PostgreSQL 16 on 2026-11-29: unit 29/29 pass, integration 19/19 pass, 0 skipped. CI run IDs and the deployed revision are recorded in the Deliverable 2 report once the release PR is merged and deployed. **"Pass" is used only for executed tests; "Planned" means not yet implemented or not yet run.**

Independent snapshot update (29 Nov): CI-only run 46268968707 verified source dea32fd (29 unit + 19 PostgreSQL integration, zero failures/skips; build/Docker pass). PR #30/#32 remain open; no accepted/deployed Sprint 2/3 main candidate is asserted. Historical results below retain their original tested commit.

Files: U = `server/tests/unit/`, I = `server/tests/integration/`.

## Functional requirements and business rules

| Requirement | Feature / responsibility | Sprint | AC | Planned test (STS) | Actual file / test | Implemented | Result @ version |
|---|---|---|---|---|---|---|---|
| FR-01 | F-01 Authentication | 1 | AC-AUTH-01, 02, 04 | TEST-I01, I02, I06 | I `api.test.js` "AC-AUTH-01", "AC-AUTH-02", "AC-AUTH-04" | Yes | Pass @ 766f8c4 |
| FR-02 | F-02 Catalogue | 1 | AC-INV-01 | TEST-I04 (list), UI journey | I `api.test.js` (items listed in setup flow); `sprint3.test.js` TEST-S3-I01 "no q returns all active" | Yes | Pass @ 766f8c4 |
| FR-03 v1.1, BR-01 | F-03 Borrow request | 1 | AC-BR-01, AC-BR-02 | TEST-U01, TEST-I04 | U `borrowRules.test.js` "AC-BR-01", "AC-BR-02"; I `api.test.js` "AC-BR-01/04..." | Yes | Pass @ 766f8c4 |
| FR-03 v1.1, BR-08 | F-03 (Lab 7 CR-L7-01) | 1 (maint.) | AC-L7-01..05 | TEST-L7-U01..03, I01..03 | U `requestCap.test.js`; I `api.test.js` "TEST-L7-I01..I03" (revised for dueDate / two-step return, Sprint 2 STS v1.1) | Yes | Pass @ 766f8c4 |
| FR-03 v1.1 UI | F-03 (Lab 7) | 1 (maint.) | AC-L7-06 | TEST-L7-M01 manual | Manual evidence must name the deployed candidate | Yes | NOT RUN / unverified on the D2 candidate |
| FR-04, BR-05 | F-03 | 1 | AC-BR-06 | TEST-I04 ownership | I `api.test.js` "AC-BR-01/04..." (non-owner 403); `sprint2.test.js` TEST-S2-I02 (borrower list only own) | Yes | Pass @ 766f8c4 |
| FR-05, BR-02 | F-04 Review | 1 | AC-BR-03 | TEST-U02, TEST-I05 | U `borrowRules.test.js`; I `api.test.js` "AC-BR-03" | Yes | Pass @ 766f8c4 |
| FR-05, BR-03 | F-04 Review | 1 | AC-BR-04 | TEST-U03, TEST-I04 | U `borrowRules.test.js` "AC-BR-04"; I `api.test.js` | Yes | Pass @ 766f8c4 |
| BR-07 | F-04 Rejection reason | 1 | AC-BR-04 (rejection) | Planned API reject/reason/repeated-decision tests | No executed API rejection test found in current suite | Yes | UNCOVERED - verification planned before final release |
| BR-04 | F-04, F-06 roles | 1 | AC-AUTH-03, AC-INV-02 | TEST-I03 | I `api.test.js` "AC-AUTH-03" | Yes | Pass @ 766f8c4 |
| FR-06 v1.0 | F-05 Return | 1 | AC-BR-05 | TEST-U04, TEST-I04 | Superseded in this feature contract by planned FR-06 v2.0; main-release acceptance pending. Ownership remains asserted by U `borrowService.test.js` (#20) | Replaced in source branch | n/a (superseded in feature contract) |
| FR-06 v2.0, BR-06 v2.0 | F-08 Return confirmation | 2 | AC-RET-01, 02, 03 | TEST-S2-U07..U09, TEST-S2-I04 | U `returnConfirmation.test.js`; I `sprint2.test.js` TEST-S2-I04; `api.test.js` "AC-BR-01/04, AC-RET-01/02" | Yes | Pass @ 766f8c4 (RED @ 6e6fea1) |
| BR-05 (#20), BR-12 | F-08 | 2 | AC-RET-04 | TEST-S2-I04 | I `sprint2.test.js` TEST-S2-I04 (other borrower 403, borrower confirm 403); U `borrowService.test.js` (#20) | Yes | Pass @ 766f8c4 |
| BR-06 v2.0 x F-07 | F-08 x F-07 | 2 | AC-RET-05 | TEST-S2-U05, TEST-S2-I05 | U `dueDates.test.js` TEST-S2-U05; I `sprint2.test.js` TEST-S2-I05 | Yes | Pass @ 766f8c4 |
| FR-07, BR-01 | F-06 Inventory admin | 1 | AC-INV-02 | TEST-I03 + TEST-L7-I04 + UI | I `api.test.js` "AC-AUTH-03" (Borrower 403) and TEST-L7-I04 (Custodian inventory 10 via API) | Yes | Pass (API) @ 766f8c4; UI manual planned on deploy |
| FR-08, BR-09 | F-07 Due dates | 2 | AC-DUE-01, AC-DUE-02 | TEST-S2-U01..U03, TEST-S2-I01 | U `dueDates.test.js`; I `sprint2.test.js` TEST-S2-I01 | Yes | Pass @ 766f8c4 (RED @ 6e6fea1) |
| FR-09, BR-10 | F-07 Overdue | 2 | AC-DUE-03, AC-DUE-04 | TEST-S2-U04, TEST-S2-I02 | U `dueDates.test.js` TEST-S2-U04; I `sprint2.test.js` TEST-S2-I02 | Yes | Pass @ 766f8c4 |
| BR-11 | F-07 x F-04 | 2 | AC-DUE-05 | TEST-S2-U06, TEST-S2-I03 | U `returnConfirmation.test.js` TEST-S2-U06; I `sprint2.test.js` TEST-S2-I03 | Yes | Pass @ 766f8c4 |
| FR-08/09 UI | F-07 | 2 | AC-DUE-06 | TEST-S2-M01 manual | Manual on deployed revision | Yes | **Planned** (run after deploy) |
| FR-06 v2.0 UI | F-08 | 2 | AC-RET-06 | TEST-S2-M02 manual | Manual on deployed revision | Yes | **Planned** (run after deploy) |
| FR-10 | F-09 Search | 3 | AC-SRCH-01..03 | TEST-S3-I01, I02 | I `sprint3.test.js` TEST-S3-I01, I02 | Yes | Pass @ 766f8c4 (RED @ 2f2c5f2) |
| FR-11, BR-13 | F-09 Report | 3 | AC-RPT-01..03 | TEST-S3-U01..U04, I03, I04 | U `reports.test.js`; I `sprint3.test.js` TEST-S3-I03, I04 | Yes | Pass @ 766f8c4 |
| FR-11 (CSV) | F-09 Export | 3 | AC-RPT-04 | TEST-S3-I05 | - | No | **Planned** - uncovered |
| FR-12, BR-14 | F-10 Audit | 3 | AC-AUD-01, 02, 04 | TEST-S3-I06, I07 | - | No | **Planned** - uncovered |
| FR-13 | F-10 Audit | 3 | AC-AUD-03 | TEST-S3-I07 | - | No | **Planned** - uncovered |

## Non-functional requirements

| Requirement | Responsibility | Sprint | Verification | Actual evidence | Result @ version |
|---|---|---|---|---|---|
| NFR-01 Security | Session auth + `requireRole` + ownership in service | 1-3 | AC-AUTH-01..04; 403 on new routes (`/overdue`, `/confirm-return`, `/reports/utilization`) | I `api.test.js` AC-AUTH-01..04; `sprint2.test.js` I02, I04; `sprint3.test.js` I02, I04 | Pass @ 766f8c4 |
| NFR-02 Persistence | PostgreSQL + Prisma transactions | 1-3 | AC-PERSIST-01; DB read-back of `dueAt`, `returnConfirmedById` | I tests read rows back with Prisma; Lab 5 restart/redeploy evidence | Pass @ 766f8c4; redeploy check **planned** for candidate deploy |
| NFR-03 Reproducibility | Lockfile, Docker, migrations | 1-3 | AC-BUILD-01 | CI `test-and-docker` on PR #30: pass (run 46266521904) | Pass on PR #30 head; candidate CI on release PR **planned** |
| NFR-04 Availability | `/api/health`, `/api/ready` | 1 | AC-OPS-01 | `deploy/smoke_test.py` | Pass on Lab 7 deploy; candidate **planned** |
| NFR-05 Usability | React UI 320 px..desktop | 1-3 | Responsive inspection; tables in `.table-scroll` | Manual | **Planned** for candidate (TEST-S3-M02) |
| NFR-06 Delivery safety | Required CI check | 1-3 | AC-CI-01 | PR #30 check `test-and-docker` | Pass |
| NFR-07 Release hardening | Audit, smoke, UAT re-test | 3 | AC-HARD-01 | - | **Planned** - uncovered |

## Coverage gaps (explicit)

| Gap | Planned verification | Owner | Target |
|---|---|---|---|
| BR-07 rejection with reason / repeated rejection | New positive + negative API regression, exact resulting state/reason/stock assertions | Natsumi | Before final verification (13 Dec at latest) |
| AC-RPT-04 CSV export | TEST-S3-I05 | Ploychanok | 2026-12-04 |
| AC-AUD-01..04 audit history | TEST-S3-I06, I07 | Natsumi | 2026-12-08 |
| AC-HARD-01 hardening | TEST-S3-M02 | Both | 2026-12-11 |
| Manual UI checks TEST-S2-M01/M02, TEST-S3-M01 | Run on deployed candidate | Ploychanok | after candidate deploy |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-10 | Sprint 1 matrix |
| 1.1 | 2026-11-29 | Lab 7 BR-08 row |
| 2.0 | 2026-11-29 | Full matrix with sprint, planned/actual test, result and version; Sprint 2/3 rows; FR-06 v1.0 marked superseded |
