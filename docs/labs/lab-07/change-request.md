# CR-L7-01 - Limit newly submitted borrow requests to three units

Status: **PROPOSED - NOT APPROVED - NO BUSINESS-RULE IMPLEMENTATION STARTED**.
Proposal version 0.1, 29 November 2026 (ICT). This is a requirement change, not a claim that the old rule is defective.
Tracking Issue: [#23](https://github.com/MiMikoChAn913/inventory-borrowing-system/issues/23).

## Approval gates

| Gate | State | Approver/date/evidence |
|---|---|---|
| Instructor/TA approval of the old-to-new rule | PENDING | Not supplied; the student confirmed on 29 November that no topic has been approved |
| Teammate review of the revised engineering contract before implementation | PENDING | Proposal/contract must be reviewed first; do not self-approve |
| RED test, implementation, GREEN, release | NOT STARTED | Start only after the approval gates; retain separate commits |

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

These are **planned assertions**, not executed RED/GREEN evidence. No old tests may be deleted merely to obtain a green run.

| ID / planned STS | Inputs/precondition | Old result | Proposed result |
|---|---|---|---|
| AC-L7-01 / TEST-L7-I01 | Borrower; stock 10; quantity 3; valid purpose | 201 PENDING | 201 PENDING, stock still 10 |
| AC-L7-02 / TEST-L7-I02 | Borrower; stock 10; quantity 4 | 201 PENDING | 400; no new request; stock still 10 - meaningful RED boundary |
| AC-L7-03 / TEST-L7-U01 | Quantity 0, -1, 1.5, string `2`, null | 400 through API | Remains 400; no record/stock change |
| AC-L7-04 / TEST-L7-I03 | Borrower; stock 2; quantity 3 | 409 | Remains 409; stock 2; no request |
| AC-L7-05 / TEST-L7-I04 | Historical PENDING qty 4, stock 10; Custodian approves; owner returns | APPROVED 10->6; RETURNED 6->10 | Same; no retroactive cap |
| AC-L7-06 / TEST-L7-I05 | New qty 3; approve then return | 10->7->10 | Same; duplicate return 409; non-owner return 403 |
| AC-L7-07 / TEST-L7-I06 | Unauthenticated or Custodian submits qty 4 | 401 / 403 | Same; no record/stock change |
| AC-L7-08 / TEST-L7-I07 | Custodian creates an item with quantity 10 | 201, 10/10 | Same; inventory is not capped at 3 |
| AC-L7-09 / TEST-L7-UI01 | Borrower opens dialog; available 2 then 10 | Max follows available | Max 2 then 3; Thai policy message; API direct qty 4 rejected |

## Compact impact analysis

| Requirement / feature | Contract sections to revise before code | AC / STS | Affected module / dependency |
|---|---|---|---|
| FR-03, BR-01 + proposed BR-08 / F-03 | SRS functional/business rules; Feature SDS request validation; contract normal/failure behavior | AC-L7-01..04; TEST-L7-U01/I01..03 | `server/src/app.js` request schema; `server/src/borrowService.js` create path; creation-specific rule helper |
| FR-03 / F-03 UI | System SDS UI/API conventions; Feature SDS borrowing inputs | AC-L7-09; TEST-L7-UI01 | `client/src/App.jsx` BorrowDialog; direct API callers remain server-validated |
| FR-05, FR-06, BR-02/03/05/06 / F-04/F-05 | Contract grandfathering note; STS preserved behaviors | AC-L7-05..07; existing AC-BR-03..06 / AC-AUTH-01..04 | Shared availability helper, approval and return transactions; guard order from Issue #20 preserved |
| FR-07 / F-06 | Explicit unchanged inventory quantity rule | AC-L7-08; TEST-L7-I07; AC-INV-02 | Inventory schema/service unchanged |
| NFR-02, data/history | SDS data model and persistence impact note | Historical qty 4+ preserved; DB assertions | Prisma integer column already supports old/new values; migration N/A because no structural change |
| NFR-03/06, release | STS regression suite and deployment evidence | Existing 10 unit + 6 integration tests retained; new tests added | Same CI, staging/main PR path, migration job, public changed/preserved checks |

Feature SDS detail currently lives in the Sprint 1 engineering contract rather than a separate per-feature file. The proposed versioned supplement supplies the affected F-03 design excerpt explicitly.

## Proposed implementation sequence after approval

1. Record instructor/TA approval, identity, date and evidence in this Issue/document.
2. Finalize relevant SRS/SDS/AC/STS v1.1 revisions, commit them and obtain Ploychanok's substantive review before code.
3. Add TEST-L7-I02 and a creation-limit boundary test against actual pre-change code; preserve failed assertions, counts and RED commit. No broken fixtures/syntax errors count as RED.
4. Implement only the creation cap/UI message in a later commit; run the same tests GREEN and all existing unit/API regressions. Include grandfathering and roles/state assertions.
5. Obtain teammate review and passing required CI into staging, then reviewed release to main. Coordinate any ongoing partner testing before deployment.
6. Record the actual new release SHA/digest/revision/run and verify both changed qty-4 rejection and preserved normal/ownership/history paths on the public deployment.
7. Refresh the five metrics on that release and finish the self-contained Parts A-D PDF. Until then, maintained-scope readiness is **NOT READY**.

## Ready-to-send TA request (student sends it)

อาจารย์/TA ครับ ทีม TH-039 พวกพี่ชอบบิด ขออนุมัติหัวข้อ Lab 7: เปลี่ยนกฎ FR-03 การยื่นคำขอยืมที่มีใน Sprint 1 จากจำนวนเต็มบวกไม่เกินสต็อกที่มี (API เดิมสูงสุด 1000) เป็นคำขอใหม่ครั้งละไม่เกิน 3 ชิ้นและไม่เกินสต็อก โดย quantity 3 รับได้เมื่อสต็อกพอ และ quantity 4 ต้องตอบ 400 โดยไม่สร้างคำขอ ไม่เปลี่ยนสต็อก คำขอเดิมที่เกิน 3 ชิ้นยังอนุมัติ/คืนได้ตามเดิม รวมถึงสิทธิ์เจ้าของและการคืนสต็อกต้องคงเดิม ฐานที่ทีมคู่ทดสอบยอมรับคือ commit 7a737a4 / revision 00007-kxx จะทำ impact analysis, contract/STS review ก่อน code และ RED/GREEN/regression ผ่าน pipeline เดิม ขณะนี้ยังไม่ได้เริ่มแก้ business rule ขอความเห็นชอบหัวข้อนี้ครับ
