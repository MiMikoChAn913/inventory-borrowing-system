# CR-L7-01 - Limit newly submitted borrow requests to three units

Status: **CONTRACT v1.1 SUBMITTED FOR TEAMMATE REVIEW - NO BUSINESS-RULE IMPLEMENTATION STARTED**.
Proposal version 0.1 drafted by Natsumi Takagi (PR #24); version 1.0 finalised by Ploychanok Imsuwan, 29 November 2026 (ICT). This is a requirement change, not a claim that the old rule is defective.
Tracking Issue: [#23](https://github.com/MiMikoChAn913/inventory-borrowing-system/issues/23).

## Approval gates

| Gate | State | Approver/date/evidence |
|---|---|---|
| Instructor/TA approval of the old-to-new rule | NOT REQUIRED | On 29 November 2026 the course staff told the class that Lab 7 topics no longer need instructor/TA approval (reported by the team; see report evidence). The rule is recorded in Issue #23 |
| Teammate review of the revised engineering contract before implementation | REQUESTED | Natsumi Takagi reviews the v1.1 contract commit on the feature PR before any implementation commit |
| RED test, implementation, GREEN, release | NOT STARTED | RED test commit may precede review; implementation commit only after the review; separate commits |

## Existing behavior and baseline

- Product/team: BorrowBox, TH-039 พวกพี่ชอบบิด, section 1; theme 2.
- Implemented Sprint 1 behavior: F-03 / FR-03 / BR-01 / AC-BR-01 and AC-BR-02.
- Accepted Lab 6 Sprint 1 reference and actual pre-change main: `7a737a44a38eb9334fa11f28202bbb878967a95e`, Cloud Run `inventory-borrowing-00007-kxx`.
- Acceptance source: [partner retest/acceptance record](https://github.com/MiMikoChAn913/inventory-borrowing-system/blob/665e4435783c3cec0bc5f992566ef59877d4afa1/docs/labs/lab-06/evidence/D-02-partner-retest-acceptance.md) and [Issue #20 retest record](https://github.com/MiMikoChAn913/inventory-borrowing-system/issues/20#issuecomment-7254132743). This is repository-recorded partner evidence, not a new acceptance decision by the agent.
- Intervening development from the original `d54664d` release: Lab 6 corrected ownership-before-state checks through PR #21/#22. That correction is preserved, not reused as the Lab 7 requirement change.
- Preparation branch starts at staging `de4ff936b11a66c116ba2656993fbdd61761623f`. Its tree equals the accepted main release; the differing SHA is a release merge commit.
- Current API request schema: `z.number().int().min(1).max(1000)` plus current-stock validation. A new request for four units with ten available is valid today. Inventory allocation happens on approval, not submission.

## Proposed changed requirement

**Old:** a Borrower may submit a positive whole-number request within available stock (API ceiling 1000). There is no small per-request allocation cap.

**New:** each newly submitted Borrower request must contain **1, 2 or 3 units**, also not exceeding the stock available at submission. Authenticated valid-role requests above 3 receive HTTP 400 and create no record or stock change. With stock 2, requesting 3 still receives HTTP 409 for insufficient stock. Existing authentication/role guards run first (401/403).

Reason: introduce a small, explicit per-request allocation policy for shared teaching equipment. This is a limit on one request, **not** a per-user cumulative quota; several separate requests remain possible and subject to Custodian review.

### Historical data and preserved behavior

- The new cap applies only when creating a request after the change is deployed.
- A previously valid PENDING or APPROVED request for 4+ units remains visible and may be approved/returned under existing stock, ownership and state rules. Do not retroactively reject or truncate it.
- Do not put the new cap in `assertAvailableQuantity`, which is also called when approving historical requests.
- Custodian inventory creation keeps its existing positive quantity/10000 ceiling; stock may exceed 3.
- Borrower ownership, role denial, state transitions, recorded rejection reason, available-stock checks, approval-time allocation and exactly-once returns remain unchanged.
- No schema/data migration: existing quantities remain valid. No secret, IAM or billing change is needed.

### UI and API scope

- Borrow dialog: show `ขอยืมได้ครั้งละไม่เกิน 3 ชิ้น`, with numeric input max `min(3, availableQuantity)`.
- API: enforce the same creation limit independently of the browser. The UI alone is not the rule boundary.
- Domain service: creation-specific validation must not constrain inventory creation or historical approvals/returns.
- No new subsystem, overdue rule, reservation calendar or other Sprint 2/3 feature is included.

## Proposed acceptance criteria and STS

Canonical versions: AC in `docs/sprints/sprint-1/inventory-borrowing.md` v1.1, tests in `docs/sprints/sprint-1/sts.md` v1.1.

| AC | Inputs/precondition | Old (v1.0) result | New (v1.1) result | STS |
|---|---|---|---|---|
| AC-L7-01 | Borrower; stock 10; quantity 3 | 201 PENDING | 201 PENDING, stock still 10 (accepted boundary) | TEST-L7-U01, TEST-L7-I01 |
| AC-L7-02 | Borrower; stock 10; quantity 4 | 201 PENDING | 400; no request; stock still 10 (rejected boundary, the RED case) | TEST-L7-U01, TEST-L7-I01 |
| AC-L7-03 | Borrower; stock 2; quantity 3 | 409 | 409 unchanged; no request | TEST-L7-U02, TEST-L7-I01 |
| AC-L7-04 | Historical PENDING qty 4, stock 10; approve; non-owner return; owner return | 200 10->6; 403; 200 6->10 | Same - no retroactive cap | TEST-L7-U03, TEST-L7-I02 |
| AC-L7-05 | Custodian or no session submits qty 4; Custodian adds item qty 10 | 403 / 401; 201 | Same - guards run before the cap; inventory not capped | TEST-L7-I03, TEST-L7-I04 (added after review), existing TEST-I03 |
| AC-L7-06 | Borrower opens borrow dialog | input max = available | Message `ขอยืมได้ครั้งละไม่เกิน 3 ชิ้น`; max = min(3, available) | TEST-L7-M01 (manual) |

Invalid quantities (0, -1, 1.5, string, null) keep returning 400 (existing AC-BR-02 / TEST-U01). No existing test is deleted or weakened; TEST-I04/I05 use quantities 1 and 2, which remain valid.

## Compact impact analysis

| Requirement / feature | SRS / Feature SDS / System SDS sections revised | AC | STS | Code module / dependency |
|---|---|---|---|---|
| FR-03, BR-08 (new) / F-03 Borrow request | SRS FR-03, BR-08, change history; Feature SDS normal workflow step 2, failure order, AC-BR-01; System SDS API conventions | AC-BR-01 (revised), AC-L7-01..03 | TEST-L7-U01/U02, TEST-L7-I01 | `server/src/domain/borrowRules.js` (new creation-only `assertWithinRequestCap`); `server/src/borrowService.js` `create` |
| FR-03 UI / F-03 | System SDS UI conventions | AC-L7-06 | TEST-L7-M01 (manual) | `client/src/App.jsx` `BorrowDialog`. The UI is guidance only; the API enforces the rule |
| FR-05/FR-06, BR-02/03/05/06 / F-04 Review, F-05 Return (callers of the shared availability helper) | Feature SDS historical-data rule | AC-L7-04, AC-BR-03..05 | TEST-L7-U03, TEST-L7-I02, TEST-U02..04, TEST-I04/I05 | `assertAvailableQuantity`, `approve`, `returnItem` - **unchanged**; the cap is not added to the shared helper |
| Roles / ownership (BR-04, BR-05, NFR-01) | Feature SDS check order | AC-L7-05, AC-AUTH-01..04 | TEST-L7-I03, TEST-I01..03/I06 | `authenticated`/`requireRole` middleware unchanged and run before the cap; Issue #20 ownership-first order kept |
| FR-07, BR-01 / F-06 Inventory | SRS BR-08 says inventory not capped | AC-L7-05, AC-INV-02 | existing TEST-I03 | `itemSchema` (1..10000) unchanged |
| Persistence / historical data / migration (NFR-02) | Feature SDS historical-data rule | AC-L7-04, AC-PERSIST-01 | TEST-L7-I02, TEST-I04 | Prisma `quantity Int` already stores all values. **Migration N/A**: no structural change and old rows stay valid |
| Request schema `app.js` (1..1000) | System SDS API conventions | AC-BR-02 | TEST-U01 | Unchanged; the cap lives in the domain service so every caller (UI, direct API) is covered |
| Delivery (NFR-03/06) | - | AC-BUILD-01, AC-OPS-01 | TEST-CI01, TEST-SMOKE01 | Same CI, staging -> main PRs, Cloud Run deploy. N/A: secrets, IAM, billing, config (none change) |

**Must stay unchanged** (protected by the existing regression suite - 10 unit + 6 integration tests, all kept - plus TEST-L7-U03/I02/I03): authentication and session behaviour, role guards, Borrower-only visibility of own requests, ownership-before-state on return (Issue #20), approval-time stock allocation in one transaction, exactly-once return, rejection with reason, inventory creation quantities.

## Proposed implementation sequence after approval

1. Record that instructor/TA approval is no longer required (course announcement, 29 November 2026) in this Issue/document.
2. Finalize relevant SRS/SDS/AC/STS v1.1 revisions, commit them and obtain Natsumi's substantive review before code (Ploychanok authored the final contract).
3. Add TEST-L7-I02 and a creation-limit boundary test against actual pre-change code; preserve failed assertions, counts and RED commit. No broken fixtures/syntax errors count as RED.
4. Implement only the creation cap/UI message in a later commit; run the same tests GREEN and all existing unit/API regressions. Include grandfathering and roles/state assertions.
5. Obtain teammate review and passing required CI into staging, then reviewed release to main. Coordinate any ongoing partner testing before deployment.
6. Record the actual new release SHA/digest/revision/run and verify both changed qty-4 rejection and preserved normal/ownership/history paths on the public deployment.
7. Refresh the five metrics on that release and finish the self-contained Parts A-D PDF. Until then, maintained-scope readiness is **NOT READY**.

