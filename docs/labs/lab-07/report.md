# CPE334 Lab 7 - Software Maintenance Metrics and Release Readiness

## Cover

| Field | Value |
|---|---|
| Team | พวกพี่ชอบบิด (Team 2) |
| Students | Natsumi Takagi - 67070505202 - `MiMikoChAn913`; Ploychanok Imsuwan - 67070505205 - `ploychanokimsu-lgtm` |
| Theme / context | Theme 2 - Inventory and Borrowing System (Borrower, Custodian) |
| Change request | CR-L7-01, Issue #23: cap new borrow requests at 3 units (FR-03 v1.1, new BR-08) |
| Repository | <https://github.com/MiMikoChAn913/inventory-borrowing-system> |
| Accepted Sprint 1 baseline | `7a737a4` (main), revision `inventory-borrowing-00007-kxx`; accepted by partner team ยอดนักบิด in Lab 6, 2026-11-29 |
| Pre-change commit | `7a737a4` (feature branch started from staging `de4ff93`, same tree) |
| Submitted main release | `3466cce` (release PR #31) |
| Deployed URL / revision | <https://inventory-borrowing-4bhkmkbela-as.a.run.app>, revision `inventory-borrowing-00008-5p4` |

## Contents

| Part | Pages | Evidence IDs |
|---|---|---|
| A Change impact and updated contract | `<p>` | A-01..A-04 |
| B Implementation and regression-safe delivery | `<p>` | B-01..B-08 |
| C Objective engineering metrics | `<p>` | C-01..C-05 |
| D Release readiness and retrospective | `<p>` | D-01 |
| Appendices | `<p>` | |

## Version table

| Stage | Commit | Revision / run | Notes |
|---|---|---|---|
| Accepted Sprint 1 baseline (Lab 6) | `7a737a4` | `inventory-borrowing-00007-kxx`, Deploy demo run 46029433147 | Partner acceptance D-02 of Lab 6 |
| Actual pre-change implementation | `7a737a4` = staging `de4ff93` | same | `de4ff93` is the staging commit merged into main as `7a737a4`; identical tree. No Sprint 2/3 code has been merged since |
| Contract v1.1 (docs only) | `444d7eb` | - | Before any code; reviewed by Natsumi (A-04) |
| RED tests (tests only) | `9831547` | CI run 46263244026 (fail, expected) | App code identical to `7a737a4` (B-01, B-02) |
| Implementation (GREEN) | `714caa9` | CI run 46265903964 (pass) | Committed after the contract review (B-03) |
| Staging integration | `1e1d7c8` (PR #25 merge) | - | Reviewed by Natsumi |
| Accepted main release | `3466cce` (PR #31 merge) | `inventory-borrowing-00008-5p4`, Deploy demo run 46267502548 | Merge commits add no code beyond `714caa9` |
| Unrelated later-sprint work | None | - | This release contains only CR-L7-01 |

## Part A - Change impact and updated contract

### A.1 Change request CR-L7-01 (Issue #23)

| Item | Value |
|---|---|
| Original Sprint 1 requirement | FR-03 v1.0: "A Borrower can submit a request for a positive available quantity with a purpose." BR-01: quantities are positive whole numbers. AC-BR-01: "a positive request within currently available stock". |
| Implemented old rule (at `7a737a4`) | API schema `quantity: z.number().int().min(1).max(1000)` plus `assertAvailableQuantity(available, quantity)`. A Borrower may request 4 units when stock is 10 -> 201 PENDING. |
| New rule (v1.1) | A **new** request may contain **1, 2 or 3 units**, and still not more than current stock. Quantity 4 or more -> **400 `BAD_REQUEST`**, no request stored, no stock change. |
| Boundaries | 3 accepted (stock 10). 4 rejected (stock 10). 3 with stock 2 stays 409 (stock check unchanged). |
| Invalid cases | 0, -1, 1.5, string, null stay 400 (existing AC-BR-02). |
| Access | Unauthenticated 401 and Custodian 403 come before the cap. Ownership-first return (Lab 6 Issue #20) unchanged. |
| Historical data | Requests stored before v1.1 with 4+ units keep their quantity and can still be approved (if stock allows) and returned by their owner. No migration. |
| Reason | Shared teaching equipment needs a small per-request allocation so one request cannot take a large share of a kit. This is a requirement change; the old behaviour was correct for v1.0. |
| Scope | Per-request cap on creation only. Not a per-user total; inventory quantities (FR-07) not capped; no new subsystem. |
| Approval | Instructor/TA approval: **not required**. On 29 November 2026 the course staff told the class that Lab 7 topics no longer need approval (A-01). The exact rule above is recorded in Issue #23. |

Evidence A-01: Issue #23 body and status comment (Appendix 1).

### A.2 Impact analysis

| Requirement / feature | SRS / Feature SDS / System SDS sections | AC | STS | Code module / dependency |
|---|---|---|---|---|
| FR-03, BR-08 (new) / F-03 Borrow request | SRS FR-03, BR-08, change history; Feature SDS workflow step 2, failure order, AC-BR-01; System SDS API conventions | AC-BR-01 (revised), AC-L7-01..03 | TEST-L7-U01/U02, TEST-L7-I01 | `domain/borrowRules.js` new creation-only `assertWithinRequestCap`; `borrowService.create` |
| FR-03 UI / F-03 | System SDS UI conventions | AC-L7-06 | TEST-L7-M01 (manual) | `client/src/App.jsx` `BorrowDialog`; guidance only, API enforces |
| FR-05/06, BR-02/03/05/06 / F-04, F-05 (callers of the shared availability check) | Feature SDS historical-data rule | AC-L7-04, AC-BR-03..05 | TEST-L7-U03, TEST-L7-I02, TEST-U02..04, TEST-I04/I05 | `assertAvailableQuantity`, `approve`, `returnItem` **unchanged**; cap deliberately not added to the shared helper |
| Roles / ownership (BR-04/05, NFR-01) | Feature SDS check order | AC-L7-05, AC-AUTH-01..04 | TEST-L7-I03, TEST-I01..03/I06 | `authenticated` / `requireRole` unchanged and run before the cap |
| FR-07, BR-01 / F-06 Inventory | SRS BR-08 (inventory not capped) | AC-L7-05, AC-INV-02 | TEST-I03 | `itemSchema` 1..10000 unchanged |
| Persistence / historical data (NFR-02) | Feature SDS historical-data rule | AC-L7-04, AC-PERSIST-01 | TEST-L7-I02, TEST-I04 | Prisma `quantity Int` unchanged. **Migration N/A**: no structural change, old rows stay valid |
| API schema (`app.js`, 1..1000) | System SDS API | AC-BR-02 | TEST-U01 | Unchanged; cap is a domain rule so every caller is covered |
| Delivery (NFR-03/06) | - | AC-BUILD-01, AC-OPS-01 | TEST-CI01, TEST-SMOKE01 | Same CI and Cloud Run pipeline. N/A: secrets, IAM, billing, config (none change) |

**Must stay unchanged**, and how it is protected: sign-in/session and role guards (TEST-I01..03, I06, L7-I03); Borrower sees only own requests; ownership before state on return (Lab 6 unit tests for #20, TEST-L7-I02); approval allocates stock in one transaction and rejects insufficient stock (TEST-I05, U02); exactly-once return (TEST-I04); stored 4-unit requests still approvable and returnable (TEST-L7-I02); inventory creation quantities (TEST-I03). All 10 existing unit and 6 integration tests are kept unmodified.

### A.3 Revised contract (v1.1) - old and new excerpts

Contract commit `444d7eb`, 2026-11-29 19:35 ICT, documentation only (no `server/` or `client/` change). Full revised sections: Appendix 2.

| Document / ID | v1.0 (accepted Sprint 1) | v1.1 (CR-L7-01) |
|---|---|---|
| SRS FR-03 | A Borrower can submit a request for a positive available quantity with a purpose. | A Borrower can submit a new request for 1, 2 or 3 units, not exceeding the currently available quantity, with a purpose. Submission does not allocate stock. |
| SRS BR-08 | (none) | A newly created request may contain at most 3 units; more -> 400, nothing stored. Creation only: pre-v1.1 requests keep their quantity and lifecycle. Per request, not per user; not inventory. |
| Feature SDS workflow step 2 | Borrower selects an available item, positive quantity and purpose. | ... a quantity of 1-3 units (v1.1) within available stock, and a purpose. |
| Feature SDS failure order | (implicit) | 401 -> 403 -> input 400 -> cap 400 -> item 404 -> stock 409 -> store PENDING; cap not in `assertAvailableQuantity` |
| AC-BR-01 | A Borrower can create a positive request within currently available stock. | A Borrower can create a request of 1-3 units within currently available stock. |
| AC-L7-01..06 | (none) | 3 accepted; 4 -> 400 no row; 3 on stock 2 -> 409; stored 4-unit request approve/return; guards first and inventory not capped; dialog message and max |
| System SDS API | 400 for validation errors | + POST `/api/borrow-requests` quantity > 3 -> 400 "A new request may contain at most 3 units." no write |
| System SDS UI | (none) | Borrow dialog states the cap; input max = min(3, available) |
| STS | TEST-U01..04, TEST-I01..06 | + TEST-L7-U01..U03, TEST-L7-I01..I03, TEST-L7-M01; old tests unchanged |

### A.4 Teammate review before implementation

Natsumi Takagi posted a COMMENT review on PR #25 on **2026-11-29 20:06 ICT**. That is after the contract commit `444d7eb` (19:35) and RED commit `9831547` (19:36), and **before the implementation commit `714caa9` (20:08)**. Full text: Appendix 3. Summary of what was checked:

- Old/new FR-03 and BR-08, and SRS / Feature SDS / System SDS impact.
- AC-L7-01..06 to STS mapping: 3 with stock 10 stays accepted with no stock allocation; 4 becomes 400 with no writes; 3 on stock 2 stays 409.
- The creation-only check keeps the shared availability helper, so stored 4-unit requests can still be approved and returned.
- Authentication and role guards stay before the cap; the Issue #20 ownership-before-state order is unchanged.
- Commit order (docs, then tests) and that `server/src`/`client/src` equal `7a737a4`. Natsumi re-ran the unit suite (13 pass / 1 fail) and checked CI run 46263244026.

**Finding P2 (inline on `sts.md`):** AC-L7-05 had no positive inventory test. No test called `POST /api/items` with 10 units, so a cap wrongly shared with inventory would not be caught. **Resolution:** commit `2693e7d` (test-only, 20:08) adds TEST-L7-I04 (Custodian creates an item with 10 units -> 201, total and available 10 in the response and the database) and the STS row. It passes on both the old and new code, as a preserved behaviour should.

Natsumi also noted that the instructor amendment drops the approval step but keeps the condition that the change is non-trivial. The policy reason and the historical-data rule are stated in A.1.

## Part B - Implementation and regression-safe delivery

### B.1 RED on the pre-change implementation

Commit `9831547` (tests only; `git diff 7a737a4 9831547 -- server/src client/src` is empty).

Test setup and assertion (`server/tests/unit/requestCap.test.js`): the real `createBorrowService(db).create` with a stubbed database whose item has stock 10; quantity 4 must reject with `BAD_REQUEST` and `borrowRequest.create` must not be called. The integration test `TEST-L7-I01` posts quantity 3, then 4, to the real API on PostgreSQL and checks status, row count and stock.

| Evidence | Command | Version | Result |
|---|---|---|---|
| B-01 (automated) | `node --test tests/unit/*.test.js` (Node v24.14.0) | `9831547`, 2026-11-29 19:36 ICT | 14 tests: 13 pass, **1 fail**, 0 skip. `TEST-L7-U01 / AC-L7-02` - "Missing expected rejection." |
| B-01 CI | `pnpm test` in `test-and-docker` | `9831547`, run 46263244026 | Same: unit 13 pass / 1 fail; job fails before integration |
| B-02 (automated) | `node --test --test-concurrency=1 tests/integration/*.test.js` (local PostgreSQL 16) | `9831547`, 2026-11-29 19:41 ICT | 9 tests: 8 pass, **1 fail**, 0 skip. `TEST-L7-I01` - status actual **201**, expected 400 |

Both failures come from the missing rule (old code stores the 4-unit request), not from a compile error or broken fixture. The preservation cases (3 accepted, 409 on low stock, stored 4-unit request approve/return, guards first) already pass on the old code, as expected.

### B.2 Implementation and GREEN

Implementation commit `714caa9` (2026-11-29 20:08 ICT), after the review. Diff of the application code (`git diff 2693e7d 714caa9 -- server/src client/src`, 3 files, +17 / -1):

```diff
--- a/server/src/domain/borrowRules.js
+++ b/server/src/domain/borrowRules.js
+// BR-08 (contract v1.1, CR-L7-01): creation-only cap. Do not call this from approval or
+// return, so requests stored before v1.1 with more than 3 units keep their lifecycle.
+export const MAX_NEW_REQUEST_QUANTITY = 3;
+
+export const assertWithinRequestCap = (quantity) => {
+  if (quantity > MAX_NEW_REQUEST_QUANTITY) {
+    throw badRequest(`A new request may contain at most ${MAX_NEW_REQUEST_QUANTITY} units.`);
+  }
+};
--- a/server/src/borrowService.js
+++ b/server/src/borrowService.js
   async create(user, input) {
     assertPositiveQuantity(input.quantity);
+    assertWithinRequestCap(input.quantity);
     const item = await db.item.findUnique({ where: { id: input.itemId } });
--- a/client/src/App.jsx
+++ b/client/src/App.jsx
+const MAX_NEW_REQUEST_QUANTITY = 3;
+        <p className="muted">ขอยืมได้ครั้งละไม่เกิน {MAX_NEW_REQUEST_QUANTITY} ชิ้น</p>
-            <input type="number" min="1" max={item.availableQuantity} ...
+            <input type="number" min="1" max={Math.min(MAX_NEW_REQUEST_QUANTITY, item.availableQuantity)} ...
```

Rule, authorization and data effects from A.2: the cap runs only in `create`, after the route guards (401/403) and before any read or write, so a rejected request writes nothing. `assertAvailableQuantity`, `approve` and `returnItem` are unchanged, so stored requests above 3 units keep their lifecycle and stock stays consistent. No schema change and no migration. The UI change is guidance only.

| Evidence | Command | Version | Result |
|---|---|---|---|
| B-03 (automated) | `node --test tests/unit/*.test.js` (Node v24.14.0) | `714caa9`, 20:08 ICT | 14 tests: **14 pass**, 0 fail, 0 skip. TEST-L7-U01 qty 4 now rejects with `BAD_REQUEST` and stores nothing |
| B-04 (automated) | `node --test --test-concurrency=1 tests/integration/*.test.js` (local PostgreSQL 16) | `714caa9`, 20:08 ICT | 10 tests: **10 pass**, 0 fail, 0 skip. TEST-L7-I01 qty 4 -> 400 `BAD_REQUEST`, 1 row, stock 10 |
| B-05 (CI) | `pnpm test`, `pnpm build`, Docker build in `test-and-docker` | `714caa9`, run 46265903964 | unit 14/14, integration 10/10, build and Docker build pass |

### B.3 Existing regression suite

Selected suite: the **whole** existing server suite, because the change touches the create path that shares validation with approval and return, and sits behind the authentication and role guards. Nothing was removed, skipped or weakened; no old expected result needed to change (TEST-I04/I05 use 1 and 2 units, which stay valid).

| Existing test | Why relevant | RED `9831547` | GREEN `714caa9` (local and CI 46265903964) |
|---|---|---|---|
| Unit AC-BR-01..05, AC-AUTH-03 (6 tests, TEST-U01..04) | Quantity, availability, state and ownership rules next to the new cap | 6/6 pass | 6/6 pass |
| Unit BR-05 #20 (4 tests, Lab 6) | Ownership-before-state on return must stay | 4/4 pass | 4/4 pass |
| Integration AC-AUTH-01..04 (4 tests, TEST-I01..03, I06) | 401/403 guards and sessions run before the cap | 4/4 pass | 4/4 pass |
| Integration AC-BR-01/04/05 (TEST-I04) | Create, approve, return and stock 2->1->2 in PostgreSQL | pass | pass |
| Integration AC-BR-03 (TEST-I05) | Approval stock check shared with the old helper | pass | pass |
| New preservation tests TEST-L7-U02/U03, L7-I02/I03 (+ L7-I04 from `2693e7d`) | Low-stock 409, stored 4-unit request, guards first, inventory not capped | pass | pass |
| **Totals** | | unit 13/14; integration 8/9 at `9831547`, 9/10 at `2693e7d` after TEST-L7-I04 was added (only the qty-4 cases fail) | **unit 14/14, integration 10/10, 0 skipped** |

### B.4 Review, integration and deployment

| Step | Evidence | Time (ICT) | Result |
|---|---|---|---|
| Issue | #23 (CR-L7-01), linked from every commit ("Refs #23", implementation "Closes #23") | 2026-11-29 | Closed automatically by the main release at 20:26 |
| Feature PR into `staging` | PR #25 `feat/23-request-cap-3` -> `staging`, commits `444d7eb` -> `9831547` -> `2693e7d` -> `714caa9` | 19:35-20:08 | CI 46263244026 RED (expected) at `9831547`; CI 46265903964 pass at `714caa9` |
| Teammate review | Natsumi: contract COMMENT review 20:06 (P2 finding), **APPROVED** 20:17 at `714caa9` (re-ran unit suite, checked CI). Appendix 3 | 20:06, 20:17 | Merged into `staging` as `1e1d7c8` (tree = `714caa9`) |
| Release PR into `main` | PR #31 `staging` -> `main`; CI 46266727586 pass (unit 14/14, integration 10/10, build, Docker) | 20:21 | Natsumi **APPROVED** 20:22 after checking the release tree equals `714caa9`; merged as `3466cce` at 20:26 |
| Deploy (Lab 5 pipeline) | Deploy demo run 46267502548 on push to `main`: test-and-docker (unit 14/14, integration 10/10), then the deploy job builds the image from `3466cce`, runs the migration job, deploys to Cloud Run and smoke-tests | 20:26-20:30 | Revision **`inventory-borrowing-00008-5p4`**, image `inventory-borrowing@sha256:c7920d98…9a3b`. Smoke: "PASS login and authenticated inventory read", "PASS health, readiness/database, and HTML" |

The maintenance change is separate from other work: release PR #31 contains only PR #25. Sprint 2 work (PR #30, due dates and custodian-confirmed return) is open on its own branch and is **not** in this release. Merge commits `1e1d7c8` and `3466cce` add no changes beyond `714caa9` (`git diff 714caa9 3466cce` is empty).

### B.5 Post-deployment checks

Revision `inventory-borrowing-00008-5p4` (`3466cce`), 2026-11-29 20:32-20:37 ICT. Synthetic seeded accounts ACC-B1 (Borrower) and ACC-C1 (Custodian), signed in through the browser; API calls sent from the signed-in page with `fetch` (bypassing the form). Full table: Appendix 5 (B-08); screenshot B-07 in Appendix 6.

| ID | Check | Expected | Actual | Result |
|---|---|---|---|---|
| P-01 | Public: health, ready, items and request with no session | 200, 200, 401, 401 | 200, 200, 401, 401 | PASS |
| P-06 (manual UI) | Borrow dialog, Arduino kit (8 of 10 available), enter 4 | Cap message, max 3, no submit | `ขอยืมได้ครั้งละไม่เกิน 3 ชิ้น`, max 3, browser blocks "Value must be less than or equal to 3." | PASS |
| P-02 **changed** | Borrower API request qty 4, stock 8 | 400, no request, stock 8 | **400** `BAD_REQUEST` "A new request may contain at most 3 units."; requests 7 -> 7; stock 8 | PASS |
| P-03 **changed boundary** | Borrower API request qty 3 | 201 PENDING, stock 8 | **201** PENDING; requests 7 -> 8; stock 8 | PASS |
| P-04, P-05 preserved access | Borrower POST /api/items; Borrower request list | 403; own requests only | 403 `FORBIDDEN`; all 8 requests belong to ACC-B1 | PASS |
| P-07, P-08, P-09 preserved domain | Custodian approves the qty-3 request; approves again; Custodian creates a borrow request | 200, stock 8 -> 5; 409; 403 | 200 APPROVED, stock **5**; 409; 403 | PASS |
| P-10, P-11 preserved domain | Borrower returns it; returns again | 200, stock 5 -> 8; 409 | 200 RETURNED, stock **8**; 409, stock 8 | PASS |

## Part C - Objective engineering metrics

Repository `MiMikoChAn913/inventory-borrowing-system` only. Window **2026-11-01 00:00 ICT to 2026-11-29 20:38 ICT** (snapshot after the Lab 7 release). Collected with `node docs/labs/lab-07/evidence/collect-metrics.mjs 3466cce 46267502548` (read-only GitHub API). Source lists: Appendix 4.

| ID | Metric and definition | Scope / time | Value | Source |
|---|---|---|---|---|
| C-01 | Issues closed in the window, by close reason (duplicates/not-planned counted separately) | Window | **5** closed, all "completed": #23, #20, #13, #9, #6 | Appendix 4 M-01 |
| C-02 | PRs merged in the window, by target branch | Window | **11**: 5 into `main` (#31, #22, #15, #11, #8), 6 into `staging` (#25, #21, #16, #14, #10, #7) | Appendix 4 M-02 |
| C-03 | Automated tests on the release: pass/fail/skip of `pnpm test` in Deploy demo run 46267502548 for `3466cce` | Snapshot, 2026-11-29 20:27 | unit **14/14** pass, 0 fail, 0 skip; PostgreSQL integration **10/10** pass, 0 fail, 0 skip | Deploy run log; B.3 |
| C-04 | UAT defects: Issues labelled `uat` + `bug` opened in the window; "resolved" = fix released to `main` and partner retest passed | Window | **1 opened, 1 resolved, 0 open** (#20, opened 11-27 21:26, closed 11-27 22:57; partner retest PASS 11-29) | Appendix 4 M-04 |
| C-05 | CI outcomes: runs of workflow `ci-docker.yml`, all branches and events | Window | **37 runs: 33 success, 2 failure, 2 cancelled** = 89% success (33/37) | Appendix 4 M-05 |

Reconciling: the 2 failures are 46263244026 (the intended Lab 7 RED commit) and 43618860017 (Lab 5 deliberate CI-gate demonstration). The 2 cancellations were superseded by a newer push to the same branch. No failure was an unexpected break.

**Interpretation (92 words).** The metrics are healthy: both CI failures were intentional and the release passes 24/24 tests. The risk is the next merge. Sprint 2 PR #30 (open, based on staging) changes the return flow and already edits the TEST-L7 unit setup to add a required due date. A careless edit there could weaken the BR-08 or Issue #20 checks. **Action:** before PR #30 merges, Natsumi reviews that every TEST-L7 and #20 assertion is unchanged (setup only) and that the full suite passes on a rebase onto `3466cce`. Owner: Natsumi; milestone: Sprint 2 release.

## Part D - Release readiness and retrospective

### D.1 Release readiness checklist - maintained Sprint 1 scope

Scope: Sprint 1 features F-01..F-06 including the approved change CR-L7-01. Sprint 2/3 work (PR #30) is not part of this release and is not counted here.

| Item | Status | Evidence / note |
|---|---|---|
| Submitted / deployed version | `3466cce` on `main` (release PR #31), Cloud Run `inventory-borrowing-00008-5p4`, image `sha256:c7920d98…9a3b` | B.4 |
| Defects by severity | Critical 0, Major 0, Minor 0 open. Minor #20 (Lab 6) closed and retested by the partner | C-04 |
| Automated tests | Unit 14/14, integration 10/10, **0 failed, 0 skipped** on the release run 46267502548 | C-03 |
| Selected user tests | Post-deploy P-01..P-11 PASS (P-06 manual UI). Lab 6 partner UAT on `00007-kxx`: Accepted | B.5 |
| Failed / skipped checks | None on the release. Expected RED failures (46263244026) are pre-implementation evidence only | B.1 |
| Technical debt | 3 items, see D.2 | D.2 |
| Configuration / secrets | No config, secret, IAM or schema change. Runtime secrets stay in Secret Manager; GitHub uses Workload Identity. No passwords in Git or this PDF | Release PR #31 review |
| Documentation / run instructions | SRS, Feature SDS, System SDS, STS and traceability at v1.1 on `main`; README run instructions unchanged and still valid | A.3 |
| Deployment / smoke | Deploy demo run 46267502548 success; smoke PASS; `/api/health` and `/api/ready` 200 at 20:34 | B.4, P-01 |

**Decision: READY** for the maintained Sprint 1 scope. The new rule works on the live release (P-02, P-03), every previously accepted behaviour checked still works (P-04..P-11, full regression suite), and nothing failed or was skipped. Outstanding items are the debt below, none of which blocks this scope.

### D.2 Technical debt

| Item | Impact | Priority | Disposition / action |
|---|---|---|---|
| The limit 3 is defined twice: `MAX_NEW_REQUEST_QUANTITY` in `borrowRules.js` and in `App.jsx` | A future change to the limit could update one and not the other; the UI would then disagree with the API (the API still enforces the rule) | Medium | Serve the limit from the API (e.g. in `/api/items` or a config endpoint) and read it in the dialog. Ploychanok, Sprint 3 |
| The dialog check (TEST-L7-M01) is manual only | A UI regression would not be caught by CI | Low | Add a component or browser test when the client gets a test runner. Natsumi, before Final Delivery |
| Five Dependabot PRs (#1-#5) open since 2026-11-13, including a major `vite` upgrade | Libraries fall behind; a later forced upgrade gets bigger | Low | Review and merge the minor ones after Deliverable 2; test the `vite` 8 upgrade on its own branch. Natsumi |

### D.3 Retrospective

- **What helped:** Writing the contract first and having it reviewed caught a real gap before any code: Natsumi's P2 finding showed that no test proved inventory was not capped, and TEST-L7-I04 now does.
- **What hurt:** Docker was not running at the start, so the first RED run had only unit results and CI stopped at the unit failure. The database RED came later, and the work was compressed into the deadline day.
- **What will change:** Before the final release we will start the local PostgreSQL (`docker compose up db`) at the beginning of each change and run both suites before pushing. Every merge into `main` will need the full 24-test suite plus a post-deploy check of one changed and one preserved path, as done here.

## Contributions

| Member | Work |
|---|---|
| Natsumi Takagi | Drafted the CR-L7-01 proposal, impact and baseline metrics (PR #24); reviewed the v1.1 contract before implementation; reviewed and approved PR #25 and release PR #31 |
| Ploychanok Imsuwan | Finalised contract v1.1 in the canonical SRS/SDS/STS; RED tests, implementation, PR #25, release and deployment; post-deployment checks; metrics refresh and this report |
| Pair work | Choice of the change and its boundaries; readiness decision and retrospective |

## AI-use declaration

Both members used AI coding assistants. They helped draft the contract revision, tests,
implementation, metric script and report text. The team reviewed all content, checked the
RED/GREEN, CI and deployment results, and made the review and readiness decisions.

## Known limitations

- The deployment uses one shared database with seeded synthetic accounts. Post-deploy checks P-02..P-11 compare stock before and after each step rather than absolute values, and they leave one RETURNED 3-unit request on ACC-B1, because Sprint 1 has no deletion feature.
- The UI check (P-06) is manual. The browser blocks a value of 4 in the form; the API rule (P-02) is the real protection.
- Instructor/TA approval was not required for Lab 7 topics according to the course staff on 29 November 2026; no separate approval record exists.
- The RED integration run was local (Docker PostgreSQL 16). CI stops at the first failing suite, so CI shows the unit RED only.
- Metrics count GitHub records only. Work outside the repository (chat coordination, manual testing time) is not measured.
