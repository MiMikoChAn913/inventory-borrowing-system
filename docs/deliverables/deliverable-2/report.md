# CPE 334 Project Deliverable 2 - Sprint 2 completion and Sprint 3 progress

**PREPARATION SNAPSHOT - NOT READY FOR SUBMISSION.** Source feature head `dea32fd9d3fbfc620a38dbe8b6c6f538fa35a06a`; accepted main snapshot `3466cce5de4b1b8156338eae4ff82aa480b37748` contains Lab 7 only. PR #30 and PR #32 are open. Sprint 2/3 have not yet been released on main or verified on the deployed candidate. This report distinguishes historical/source-branch evidence from pending release evidence. Snapshot refreshed 29 November 2026 (Asia/Bangkok).

## Cover

| Field | Value |
|---|---|
| Team | พวกพี่ชอบบิด - TH-039, Section 1 (Theme 2) |
| Students | Natsumi Takagi - 67070505202 - `MiMikoChAn913`; Ploychanok Imsuwan - 67070505205 - `ploychanokimsu-lgtm` |
| Theme / context | Theme 2 - Inventory and Borrowing System (BorrowBox). Borrowers request equipment; Custodians review, confirm returns and track stock. |
| Repository | <https://github.com/MiMikoChAn913/inventory-borrowing-system> |
| Accepted Sprint 1 | Tag `deliverable-1-v1.0` (`af66ba5`); accepted Sprint 1 release after Lab 6 fix `7a737a4`, revision `inventory-borrowing-00007-kxx`, partner acceptance 2026-11-29 |
| Accepted Sprint 2 release | NOT YET RELEASED ON MAIN; PR #30 is open. Do not claim the proposed `sprint-2-v2.0` tag exists. |
| Submitted candidate (immutable) | NOT YET SELECTED. Working source snapshot is `dea32fd9d3fbfc620a38dbe8b6c6f538fa35a06a`; it is not a submitted main release or an asserted tag. |
| Deployed URL / version | Existing BorrowBox URL: <https://inventory-borrowing-4bhkmkbela-as.a.run.app>. Sprint 2/3 candidate deployment, `/api/version`, revision and deploy run are NOT YET VERIFIED. |
| Test accounts | Synthetic seed accounts; credentials supplied through the private course handoff only |

## Contents

| Part | Points | Section | Pages | Key IDs |
|---|---|---|---|---|
| A Sprint 1 continuity and change status | 5 | A | Generated in PDF navigation | A-01 version table, A-02 register, A-03 continuity demo |
| B Sprint 2 contracts and working increment | 25 | B, Appendix S2 | Generated in PDF navigation | F-07, F-08, AC-DUE-01..06, AC-RET-01..06, TEST-S2-U01..I06, B-01..B-07 |
| C Sprint 3 contracts and working progress | 15 | C, Appendix S3 | Generated in PDF navigation | F-09, F-10, AC-SRCH-01..03, AC-RPT-01..04, AC-AUD-01..04, C-01..C-03 |
| D Requirements and traceability | 10 | D, Appendices SRS/FI/SDS/TM | Generated in PDF navigation | FR-01..13, BR-01..14, NFR-01..07 |
| E Integrated release candidate | 15 | E | Generated in PDF navigation | E-01..E-08 |
| Appendices | - | S2, S3, SRS, FI, SDS, TM, Sprint 1 contract, logs | Generated in PDF navigation | |

## Version table

| Stage | Commit | Run / revision | Notes |
|---|---|---|---|
| Deliverable 1 / Sprint 1 tag | `af66ba5` (`deliverable-1-v1.0`) | - | Original Sprint 1 slice |
| Accepted Sprint 1 (Lab 6) | `7a737a4` | `inventory-borrowing-00007-kxx` | Includes UAT-06 fix #20 |
| Lab 7 maintenance CR-L7-01 | staging `1e1d7c8` (PR #25), main `3466cce` via merged PR #31 | CI 46266727586 (release PR) | 3-unit cap, separate from Sprint 2 work |
| Sprint 2 contract | `8637342` | - | Before any Sprint 2 code |
| Sprint 2 RED | `6e6fea1` | local log S2-RED | 11 unit + 6 integration fail on missing behaviour |
| Sprint 2 GREEN | `f570c44` | CI 46266521904 (PR #30) pass | 21/21 unit, 11/11 integration |
| Sprint 2 + Lab 7 integration | `56228db` | CI 46266987968 (PR #30) pass | Lab 7 tests revised for dueDate / two-step return |
| Sprint 3 contract | `2ff61ba` | - | F-09 + F-10 contracts |
| Sprint 3 RED / GREEN | `2f2c5f2` / `26a3404` | local logs S3-RED/S3-GREEN | 4+4 fail, then pass |
| Working source snapshot | `dea32fd` (includes `c27a1f8` version endpoint) | Local unit re-run: 29/29; full-suite CI recorded below | Feature branch, not an accepted main candidate |
| Accepted Sprint 2 release on main | NOT YET RELEASED ON MAIN | NO MAIN SPRINT 2 RELEASE CI YET | |
| Submitted candidate on main | NO SUBMITTED MAIN CANDIDATE | NO MAIN CANDIDATE CI YET, NO VERIFIED D2 REVISION | |

# Part A - Sprint 1 continuity and change status

## A-01 Accepted Sprint 1 baseline

Sprint 1 (F-01..F-06) was released as `deliverable-1-v1.0` (`af66ba5`). Lab 6 partner UAT found UAT-06; the fix (#20) was released as `7a737a4` and the partner team ยอดนักบิด re-tested it on revision `inventory-borrowing-00007-kxx` on 2026-11-29 15:32 ICT and recorded **Sprint 1 Accepted**.

## A-02 Change and defect register

| ID | Source | Affected requirement / feature | Accepted decision | Status | Fix / change release | Re-test outcome |
|---|---|---|---|---|---|---|
| #9 | Lab 5 deployment | NFR-03/04, deploy pipeline | Fix invalid Cloud Run job Cloud SQL flag | Resolved | PR #10 (`ce40367`), release PR #11 (`af66ba5`) | Subsequent main deploy run 46029433147 passed |
| #12 | Lab 5 CI gate evidence | NFR-06 | Evidence-only PR to show failing gate blocks merge | Closed (intended) | not merged | Gate blocked merge as required |
| UAT-06 / #20 | Lab 6 partner UAT | FR-06, BR-05 (F-05) | Defect: non-owner return answered 409 instead of 403. Fix: ownership before state | Resolved | PR #21 -> release PR #22 (`7a737a4`) | Partner re-test PASS 2026-11-29; unit TEST for #20 in suite; still green on candidate |
| CR-L7-01 / #23 | Lab 7 maintenance | FR-03 v1.1, new BR-08 (F-03) | Requirement change: new requests capped at 3 units; historical rows untouched | Released on main via PR #31; D2 candidate re-test still pending | PR #25 (`1e1d7c8`), PR #31 (`3466cce`) | TEST-L7-U01..I03 green on candidate after Sprint 2 revision (STS v1.1) |
| BL-S2-01 | Existing Sprint 2 plan; release acceptance pending | FR-06 / BR-06 / AC-BR-05 (F-05) | Return becomes two-step (F-08). Planned in `docs/sprints/plan.md` and SRS assumptions since Sprint 1 | Implemented on feature branch; review/release pending | PR #30 | TEST-I04 revised (versioned), passes on source branch |
| BL-S2-02 | Sprint 2 | FR-03 (create) | `dueDate` required (FR-08) | Implemented | PR #30 | Sprint 1/Lab 7 create tests updated with `dueDate`; assertions unchanged |
| D2-OPEN-01 | Self-review | F-09 | CSV export (AC-RPT-04) not yet implemented | Remaining | planned | TEST-S3-I05 planned |

Baseline revisions and rationale: FR-03 v1.1 was reviewed/released through Lab 7 (per-request allocation for shared kits). FR-06 v2.0 / BR-06 v2.0 implement the existing Sprint 2 plan, with feature review and main-release acceptance still pending: stock is restored only when the Custodian physically receives the item. FR-08..FR-13 and BR-09..BR-14 are the planned Sprint 2/3 scope. Document history is preserved; no completed PR #30/#32 approval is claimed.

## A-03 Continuity demonstration of the original Sprint 1 journey (on the candidate)

Journey J1 of the API demonstration (`scripts/demo-journeys.mjs`, log `E-DEMO-local.log`, candidate code `e3b2cbc`; to be repeated on the deployed candidate as E-DEMO-deployed):

| Step | Role | Expected | Actual |
|---|---|---|---|
| Login | Borrower, Custodian | 200 | 200 / 200 |
| Custodian adds item qty 5 (AC-INV-02) | Custodian | 201 | 201 |
| Borrower requests qty 2 (AC-BR-01) | Borrower | 201 PENDING | 201 PENDING |
| Custodian approves (AC-BR-04) | Custodian | 200, stock 3 | 200, stock 3 |
| Return (now report + confirm) | Borrower, Custodian | RETURN_REQUESTED stock 3; RETURNED stock 5 | as expected |
| New session retrieves request (AC-PERSIST-01) | Borrower | RETURNED from DB | RETURNED |

Automated Sprint 1 regression (TEST-I01..I06, TEST-U01..U04, #20 tests, TEST-L7-U01..I03) passes on the candidate: see E-02.

# Part B - Sprint 2 contracts and working increment

The complete Sprint 2 contract (requirements, feature SDS and workflow, API/data/UI definitions, validation/errors/boundaries/permissions, numbered AC, Definition of Done) and STS v1.0 + v1.1 are in **Appendix S2** and were committed in `8637342` **before** any Sprint 2 code (`6e6fea1` tests, `f570c44` implementation). Layers that needed no change: authentication/sessions and the items API (stated in the contract module table).

## B-01 Sprint 2 feature completion table

| Feature | AC | Implementation | Executed verification | Result | Accepted release |
|---|---|---|---|---|---|
| F-07 Due dates and overdue | AC-DUE-01 due date stored | `dueDates.js`, `borrowService.create`, migration | TEST-S2-U01, U03, I01; demo J2 | Pass | NOT YET RELEASED ON MAIN |
| | AC-DUE-02 invalid/past/+15 rejected | `assertDueDateWindow` | TEST-S2-U01, U02, I01; demo J2 | Pass | NOT YET RELEASED ON MAIN |
| | AC-DUE-03 overdue flag | `isOverdue`, `present()` | TEST-S2-U04, I02 | Pass | NOT YET RELEASED ON MAIN |
| | AC-DUE-04 Custodian overdue list, Borrower 403 | `GET /overdue` | TEST-S2-I02; demo J2 | Pass | NOT YET RELEASED ON MAIN |
| | AC-DUE-05 no approval after due date | `assertNotPastDue` | TEST-S2-U06, I03 | Pass | NOT YET RELEASED ON MAIN |
| | AC-DUE-06 UI picker and badges | `App.jsx` | TEST-S2-M01 manual | NOT RUN on deployed candidate | NOT YET RELEASED ON MAIN |
| F-08 Return confirmation | AC-RET-01 report, no stock change | `returnItem` | TEST-S2-U07, I04; demo J1 | Pass | NOT YET RELEASED ON MAIN |
| | AC-RET-02 confirm restores stock in transaction | `confirmReturn` | TEST-S2-U08, I04; demo J1 | Pass | NOT YET RELEASED ON MAIN |
| | AC-RET-03 only RETURN_REQUESTED, once | conditional update | TEST-S2-U08, U09, I04 | Pass | NOT YET RELEASED ON MAIN |
| | AC-RET-04 Borrower confirm 403; non-owner 403 | `requireRole`, #20 guard | TEST-S2-I04; demo J1 | Pass | NOT YET RELEASED ON MAIN |
| | AC-RET-05 returnedLate | `isReturnedLate` | TEST-S2-U05, I05 | Pass | NOT YET RELEASED ON MAIN |
| | AC-RET-06 UI confirm button | `App.jsx` | TEST-S2-M02 manual | NOT RUN on deployed candidate | NOT YET RELEASED ON MAIN |
| Regression | AC-S2-REG | - | Full Sprint 1 + Lab 7 suite | Pass | NOT YET RELEASED ON MAIN |

No required Sprint 2 feature was moved to Sprint 3.

## B-02 TDD red/green evidence

| Step | Commit | Command | Result |
|---|---|---|---|
| Contract + STS | `8637342` | - | docs only |
| RED | `6e6fea1` (schema, migration, interface stubs, tests) | `node --test tests/unit/*.test.js` | tests 21, pass 10, **fail 11**, skipped 0 |
| RED | `6e6fea1` | `node --test --test-concurrency=1 tests/integration/*.test.js` | tests 11, pass 5, **fail 6**, skipped 0 |
| GREEN | `f570c44` | same unit command | tests 21, pass 21, fail 0, skipped 0 |
| GREEN | `f570c44` | same integration command | tests 11, pass 11, fail 0, skipped 0 |

The RED failures are assertion failures caused by missing behaviour (e.g. `dueAt` stored as null, `Missing expected rejection (isConflict)`, return still `RETURNED`, `/overdue` and `/confirm-return` 404), not compile errors: the stubs export the interface with no behaviour. Full logs: `docs/sprints/sprint-2/evidence/S2-RED-*.log`, `S2-GREEN-*.log` (Appendix L).

## B-03 Test excerpt 1 - cross-feature rule (F-07 x F-04, BR-11) and two-step stock rule

```js
// server/tests/integration/sprint2.test.js
test("TEST-S2-I03 / AC-DUE-05: a PENDING request past its due date cannot be approved", async () => {
  const kit = await newItem("S2 expired kit", 5);
  const expired = await db.borrowRequest.create({ data: {
    borrowerId: users.borrower.id, itemId: kit.id, quantity: 1,
    purpose: "Due date already passed", dueAt: endOfBangkokDay(-1) } });
  const response = await custodian.post(`/api/borrow-requests/${expired.id}/approve`);
  assert.equal(response.status, 409);
  assert.equal(await stockOf(kit.id), 5);
  assert.equal((await db.borrowRequest.findUnique({ where: { id: expired.id } })).status, "PENDING");
});
```

Result @ `f570c44` and candidate: `✔ TEST-S2-I03 / AC-DUE-05 ...` (RED @ `6e6fea1`: `✖ ... Expected values to be strictly equal: 200 !== 409`).

## B-04 Test excerpt 2 - access restriction (F-08, BR-12 / BR-05)

```js
// server/tests/integration/sprint2.test.js (TEST-S2-I04, excerpt)
const stranger = await otherBorrower.post(`/api/borrow-requests/${id}/return`);
assert.equal(stranger.status, 403);                         // not the owner
const reported = await borrower.post(`/api/borrow-requests/${id}/return`);
assert.equal(reported.body.request.status, "RETURN_REQUESTED");
assert.equal(await stockOf(kit.id), 1);                     // no stock change yet
const borrowerConfirm = await borrower.post(`/api/borrow-requests/${id}/confirm-return`);
assert.equal(borrowerConfirm.status, 403);                  // role forbidden, backend enforced
const confirmed = await custodian.post(`/api/borrow-requests/${id}/confirm-return`);
assert.equal(await stockOf(kit.id), 3);                     // restored once
const again = await custodian.post(`/api/borrow-requests/${id}/confirm-return`);
assert.equal(again.status, 409);                            // no double restore
```

Result: `✔ TEST-S2-I04 / AC-RET-01..04` (unit 21/21, integration 11/11 @ `f570c44`; 29/29 and 19/19 @ candidate).

## B-05 Selected program code (F-08 confirmation transaction)

```js
// server/src/borrowService.js
async confirmReturn(user, requestId) {
  const at = now();
  return present(await db.$transaction(async (tx) => {
    const request = await tx.borrowRequest.findUnique({ where: { id: requestId } });
    if (!request) throw notFound("Borrow request not found.");
    assertReturnRequested(request.status);                        // 409 otherwise
    await tx.item.update({ where: { id: request.itemId },
      data: { availableQuantity: { increment: request.quantity } } });
    try {   // status-conditional update: a concurrent second confirm rolls back -> 409
      return await tx.borrowRequest.update({
        where: { id: request.id, status: "RETURN_REQUESTED" },
        data: { status: "RETURNED", returnedAt: at, returnConfirmedById: user.id },
        include: requestInclude });
    } catch (error) {
      if (error?.code === "P2025") assertReturnRequested("RETURNED");
      throw error;
    }
  }), at);
}
```

## B-06 Program demonstrations (Sprint 2 features)

From `E-DEMO-local.log` (local candidate `e3b2cbc`, PostgreSQL 16, synthetic data). The deployed rerun has NOT YET occurred. This is Ploychanok's committed local transcript (e3b2cbc plus the then-uncommitted demo script), not independently observed production evidence.

| Evidence | Feature/AC | Role | Starting condition | Steps | Expected | Actual |
|---|---|---|---|---|---|---|
| B-06a | F-07 AC-DUE-01/02 | Borrower | Demo kit qty 5, Bangkok today 2026-11-29 | Create due 2026-12-13, 2026-12-14, 2026-11-28 | 201; 400 "within 14 days"; 400 "cannot be in the past" | 201; 400; 400 |
| B-06b | F-07 AC-DUE-04 | Borrower / Anonymous / Custodian | - | GET `/overdue` | 403 no data; 401; 200 | 403 (`requests` absent); 401; 200 |
| B-06c | F-08 AC-RET-01..04 | Borrower, Custodian | Approved qty 2, stock 3 | report; borrower confirm; custodian confirm; confirm again | RETURN_REQUESTED stock 3; 403; RETURNED stock 5; 409 | as expected |
| B-06d | AC-PERSIST-01 | Borrower (new session) | after B-06c | GET own requests | RETURNED with dueAt, returnRequestedAt, returnedAt | `dueAt 2026-12-06T16:59:59.999Z, returnRequestedAt 13:24:58.261Z, returnedAt 13:24:58.324Z, returnedLate false` |
| B-06e | AC-DUE-06, AC-RET-06 | UI | deployed candidate | Screenshots: borrow dialog date picker; Custodian "ยืนยันรับคืน"; overdue panel | as contract §3.3 | NOT CAPTURED - deployed candidate UI checks pending |

## B-07 Issue / PR chains (reviewed integration)

| Chain | Issue | Branch | PR | Author / reviewer | Review | CI | Staging / release |
|---|---|---|---|---|---|---|---|
| 1 (Sprint 2) | #26 F-07, #27 F-08 (2026-11-29) | `feature/26-27-sprint-2` | #30 -> `staging` | ploychanokimsu-lgtm / MiMikoChAn913 (review PENDING) | Substantive review PENDING | 46266521904, 46266987968 pass | NOT YET MERGED, release PR NOT YET OPENED -> main NOT YET RELEASED ON MAIN |
| 2 (Lab 6 defect) | #20 UAT-06 (2026-11-27) | `fix/20-return-ownership-before-state` | #21 -> `staging`, merged 2026-11-27 15:03 UTC | ploychanokimsu-lgtm / MiMikoChAn913 | APPROVED: "ownership guard now runs before the state guard ... RED f8bab51 ... 3 failed because actual 409 != expected 403; GREEN f854ea5 ... all passing ... CI run 46016149386 also passed" | 46016149386 pass | release PR #22 -> main `7a737a4`; partner re-test PASS |
| (also) Lab 7 | #23 | `feat/23-request-cap-3` | #25 -> staging (merged 2026-11-29 13:17 UTC), #31 -> main | ploychanokimsu-lgtm / MiMikoChAn913 | contract review before code + APPROVED implementation review | 46263244026 RED fail (expected), 46265903964 pass | #31 merged 29 Nov 13:26:51 UTC -> main `3466cce` |
| 3 (Sprint 3) | #28 | `feature/28-search-utilization` | #32 (stacked on #30, retargets to `staging`) | ploychanokimsu-lgtm / MiMikoChAn913 (review PENDING) | Review PENDING | No automatic PR #32 CI on feature-base target; separate CI-only run is recorded in this snapshot | PENDING - no evidence recorded |

# Part C - Sprint 3 contracts and working progress

The complete Sprint 3 contract and STS (F-09 search/report, F-10 audit/hardening) are in **Appendix S3**, committed in `2ff61ba` before Sprint 3 code.

## C-01 Status of Sprint 3 work

| Item | Planned | In progress | Implemented | Tested | Accepted |
|---|---|---|---|---|---|
| F-09 search AC-SRCH-01..03 | ✓ | | ✓ `26a3404` | ✓ TEST-S3-I01, I02 pass | NOT ACCEPTED ON MAIN |
| F-09 report AC-RPT-01..03 | ✓ | | ✓ `26a3404` | ✓ TEST-S3-U01..U04, I03, I04 pass | NOT ACCEPTED ON MAIN |
| F-09 CSV AC-RPT-04 | ✓ | | | | |
| F-10 audit AC-AUD-01..04 | ✓ | | | | |
| F-10 hardening AC-HARD-01 | ✓ | | | | |

## C-02 Implemented Sprint 3 rule (BR-13) and evidence

RED `2f2c5f2`: unit `tests 4, pass 0, fail 4`; integration `tests 4, pass 0, fail 4` (search ignored `q`; `/api/reports/utilization` 404). GREEN `26a3404`: full suite unit 25/25, integration 15/15. Demo J3 (E-DEMO-local): case-insensitive search returns 1 item; 101-char query 400; Borrower report 403; Custodian report row `total 5, available 5, onLoan 0, pending 1, returned 1, consistent true`.

```js
// server/tests/unit/reports.test.js
test("TEST-S3-U02 / AC-RPT-01: a stock/loan mismatch is reported as inconsistent, not hidden", () => {
  const items = [{ id: "kit", name: "Kit", totalQuantity: 10, availableQuantity: 9 }];
  const [row] = buildUtilizationReport(items, [req("kit", "APPROVED", 3)], now).items;
  assert.equal(row.onLoanQuantity, 3);
  assert.equal(row.consistent, false);
});
```

## C-03 Remaining-work plan (to 13 December 2026)

Final examinations run 1-11 December; work is bounded and front-loaded.

| Feature / defect | Current status | Remaining action | Owner and target |
|---|---|---|---|
| PR #30 (F-07, F-08) | AC-DUE-01..05, AC-RET-01..05 implemented, tested @ `56228db`, CI pass | Teammate review; merge to staging; release to main; tag `sprint-2-v2.0`; run TEST-S2-M01/M02 on deploy | Natsumi (review) / Ploychanok (release, manual tests); checkpoint prerequisite, target 2026-11-29 before 23:59, NOT ACHIEVED |
| PR #32 (F-09 search + report) | AC-SRCH-01..03, AC-RPT-01..03 tested @ `26a3404` | Review; merge after #30; TEST-S3-M01 on deploy | Natsumi / Ploychanok; checkpoint prerequisite, target 2026-11-29 before 23:59, NOT ACHIEVED |
| AC-RPT-04 CSV export | Planned; contract and TEST-S3-I05 defined | RED test, implement `/api/reports/utilization.csv`, UI download button | Ploychanok; 2026-12-04 |
| F-10 audit AC-AUD-01..04 | Planned; contract, data design and TEST-S3-I06/I07 defined | Migration `BorrowEvent`; write events in each transaction; history endpoint + UI | Natsumi; 2026-12-08 |
| AC-HARD-01 hardening | Planned | `pnpm audit --prod`, 320 px check, dependency PRs (#dependabot) triage | Both; 2026-12-11 |
| UAT re-tests | Lab 6 UAT-06 re-tested PASS | Ask partner team to re-run UAT-01..06 on the final release (two-step return changes UAT return step) | Ploychanok; 2026-12-11 |
| Final regression + release | - | Full suite, smoke, demo journeys on final tag; final video | Both; 2026-12-12 / release 2026-12-13 |

# Part D - Updated requirements and test traceability

The complete current documents are in the appendices: **SRS v2.1** (Appendix SRS), **Feature inventory** with status (Appendix FI), **System-Level SDS v2.1** (Appendix SDS) and the **complete traceability matrix** (Appendix TM), which records requirement -> feature -> sprint -> AC/NFR -> planned test -> actual file/test -> implemented? -> result @ version, the superseded FR-06 v1.0, and the explicit coverage gaps (AC-RPT-04, AC-AUD-01..04, AC-HARD-01, manual UI checks pending on the deployed candidate). Baseline changes are listed in A-02.

# Part E - Integrated release candidate

## E-01 Integrated behaviour and cross-feature checks

| Check | Why it matters | Evidence | Result |
|---|---|---|---|
| Lab 7 cap + Sprint 2 dueDate on create | Two rule changes on the same endpoint | TEST-L7-I01..I03 revised (STS v1.1); check order 401->403->400->cap->due->404->409 | Pass |
| Historical (pre-v1.1) qty-4 request through two-step return | Lab 7 historical-data rule x F-08 | TEST-L7-I02 revised | Pass |
| Overdue x return report | Reported loans must leave the overdue list | TEST-S2-U04, I05 | Pass |
| Approval x due date | F-07 changes F-04 | TEST-S2-I03 | Pass |
| Report x F-07/F-08 statuses | On-loan includes RETURN_REQUESTED; overdue rule shared | TEST-S3-U01, U03, I03 | Pass |
| Ownership (#20) after F-08 | Earlier fix must survive | `borrowService.test.js` #20 tests, TEST-S2-I04 | Pass |

## E-02 Build, automated suite and CI on the candidate

| Command | Version | Tests | Pass | Fail | Skipped |
|---|---|---|---|---|---|
| `pnpm install --frozen-lockfile` | PR #30 `56228db`, CI 46266987968 | - | success | - | - |
| `node --test tests/unit/*.test.js` (`pnpm test:unit`) | `766f8c4` | 29 | 29 | 0 | 0 |
| `node --test --test-concurrency=1 tests/integration/*.test.js` (`pnpm test:integration`) | `766f8c4` | 19 | 19 | 0 | 0 |
| `pnpm build` (Vite client + server check) | `c27a1f8` | - | ok | - | - |
| CI `test-and-docker` (install, migrate, tests, build, Docker build) | PR #30 head `56228db` | run 46266987968 | success | | |
| CI on release PR to main | NO SUBMITTED MAIN CANDIDATE | NOT YET RUN ON MAIN CANDIDATE | PENDING - no evidence recorded | | |

Historical RED failures are retained separately. The cited GREEN runs have zero failed/skipped tests. Not yet executed: manual UI checks TEST-S2-M01/M02, TEST-S3-M01 (run on the deployed candidate).

## E-03 Deployment

Delivery uses the Lab 5 pipeline: merge to `main` -> `Deploy demo` workflow -> CI job -> image tagged with the full commit SHA (now also baked in as `APP_COMMIT`) -> Cloud Run job `inventory-migrate` (`prisma migrate deploy` applies `20261129000000_sprint2_due_return_confirmation`) -> Cloud Run service revision -> `deploy/smoke_test.py`.

| Evidence | Value |
|---|---|
| E-03a Deploy demo run | NO VERIFIED D2 DEPLOY RUN |
| E-03b `GET /api/version` | PENDING - no evidence recorded |
| E-03c smoke test output | NOT YET RECORDED |
| E-03d post-deploy demo journeys (`BASE_URL=<deployed> node scripts/demo-journeys.mjs`) | NOT YET RUN - no deployed result claimed |
| E-03e persistence after redeploy | J1 request retrieved from a new session after a real candidate redeploy: NOT YET RUN (AC-PERSIST-01) |

## E-04 Setup summary

- Dependencies: Node 24, pnpm 11 (corepack), PostgreSQL 16, Docker.
- Environment variables (`.env.example`): `DATABASE_URL`, `PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `COOKIE_SECURE`, `SESSION_TTL_HOURS`, `SEED_BORROWER_EMAIL`, `SEED_BORROWER_PASSWORD`, `SEED_CUSTODIAN_EMAIL`, `SEED_CUSTODIAN_PASSWORD`; build arg `APP_COMMIT`. Production secrets are in Secret Manager; none are in Git or this PDF.
- Local: `corepack enable && pnpm install --frozen-lockfile`; `pnpm db:generate && pnpm db:deploy && pnpm db:seed`; `pnpm dev` or `docker compose up --build`.
- Tests: `pnpm test:unit`; `pnpm test:integration` (disposable migrated PostgreSQL); `pnpm build`.
- Demo: `BASE_URL=... DEMO_BORROWER_EMAIL=... DEMO_BORROWER_PASSWORD=... DEMO_CUSTODIAN_EMAIL=... DEMO_CUSTODIAN_PASSWORD=... node scripts/demo-journeys.mjs`.
- Deploy: PR `staging` -> `main` (reviewed, CI green) triggers `Deploy demo`; rollback via `workflow_dispatch` with an existing image SHA.

## E-05 Release readiness review

**NOT READY for Deliverable 2 submission.** Code exists on feature branches, but accepted Sprint 2 and integrated main candidate releases, substantive feature reviews, deployed manual checks and redeploy persistence evidence are still outstanding.

| Area | Status |
|---|---|
| Sprint 1 (incl. #20, CR-L7-01) | Ready - regression green on candidate |
| Sprint 2 F-07, F-08 | Implemented and verified (automated); **ready once** PR #30 is reviewed/released and manual UI checks pass |
| Sprint 3 F-09 search/report | Implemented and verified (automated); CSV pending |
| Sprint 3 F-10 | Not started (planned 2026-12-08) |
| Known defects | No new defect was independently reproduced during report preparation; PR #30/#32 still need substantive code review. Open coverage/release gaps are listed; this is not a defect-free claim. |
| Technical debt | (1) Sprint 1 `approve` checks stock in a read-then-write transaction (same pattern as before); acceptable at course load, revisit with F-10 transaction changes. (2) Due-date window computed in server time (UTC+7 fixed offset) - correct for Thailand (no DST); documented. (3) Manual UI checks not automated (no E2E framework). |
| Configuration / secrets | Unchanged; new build arg only; migration additive |

## E-06 Contributions and AI-use declaration

| Student | Contribution |
|---|---|
| Ploychanok Imsuwan | Sprint 2/3 Issues, contracts/STS, RED/GREEN implementation of F-07/F-08/F-09, docs updates, demo script, this report |
| Natsumi Takagi | Lab 7 proposal and substantive contract/implementation/release reviews on PR #25/#31; Deliverable 2 evidence reconciliation, PDF generation and verification. Sprint 2/3 reviews and deployment checks remain pending. |

AI use: The source report records Claude Code (Anthropic) assistance for Ploychanok's contracts, tests, implementation and initial report. Codex assisted Natsumi's PR #25/#31 reviews, evidence checks, report corrections and PDF generation. The report distinguishes recorded teammate local runs, independently inspected CI and the tests re-run by Codex. PR #25/#31 have substantive reviews; no completed review of PR #30/#32 or deployed Sprint 2/3 acceptance is claimed. Test excerpts/logs retain their source versions.

## E-07 Known limitations

- The submitted candidate commit, CI run and Cloud Run revision are filled in only after the teammate-reviewed release; until then the verified version is the feature-branch head listed in the version table.
- Manual UI checks and screenshots are pending deployment.
- CSV export and audit history are not implemented; their contracts and planned tests remain in the appendices.
- The exact candidate commit and deployed version must replace this preparation snapshot after reviewed integration. A new-session local read-back proves storage, not survival across process restart/redeploy.
- The original source report referenced several historical feature commits; their results are attributed to those versions rather than silently relabelled as the new snapshot.


## E-08 Independently verified working-source CI

This verification is for the immutable **feature source** `dea32fd9d3fbfc620a38dbe8b6c6f538fa35a06a`, not an accepted main release. Natsumi/Codex triggered the existing CI-only workflow because PR #32 is stacked on a feature branch and had no automatic PR workflow on this head. No deployment was triggered.

| Evidence | Actual observed result |
|---|---|
| CI run / job | 46268968707 / 141365306108; workflow_dispatch, completed 29 Nov 2026 13:44:44 UTC |
| Unit suite | tests 29, pass 29, fail 0, skipped 0 |
| PostgreSQL integration suite | tests 19, pass 19, fail 0, skipped 0 |
| Build / delivery checks | production build, deployment-script syntax checks and Docker image build all PASS |
| Sprint 2 integration checkpoint | PR #30 head 56228db, CI 46266987968: unit 25/25 and integration 15/15 PASS |
| Local reviewer re-run | Full unit suite at dea32fd: 29/29 PASS |
| Scope of this evidence | Feature-source behavior only; it does not establish peer acceptance, main integration, UI inspection, production persistence or final release readiness |

Actual selected output is reproduced in Appendix CI; full original job: <https://github.com/MiMikoChAn913/inventory-borrowing-system/actions/runs/46268968707/job/141365306108>.

**Traceability correction:** the existing suite exercises positive quantity/stock/state/ownership paths, but no executed API test of rejection with a reason (BR-07) was found. This is an explicit verification gap, not a new reproduced product defect. Natsumi should add positive/empty-reason/repeated-rejection checks before final verification; the complete matrix records this gap without mapping unrelated green tests to it.

# Appendices

The following appendices reproduce the current repository documents in full.
