## Status
PROPOSED / NOT APPROVED. The student confirmed on 29 November 2026 that no Lab 7 topic has instructor/TA approval. No business-rule implementation has started. This issue is a concrete request to obtain approval, not evidence that approval happened.

## Existing Sprint 1 behavior and reference
F-03 / FR-03 / BR-01 / AC-BR-01/02 already implement positive request quantities subject to current stock, with the API's 1..1000 input range. The accepted Lab 6 baseline and actual pre-change main are 7a737a44a38eb9334fa11f28202bbb878967a95e / inventory-borrowing-00007-kxx. Partner acceptance is recorded in Issue #20's 29 November retest comment and PR #18's D-02 partner record. The Lab 6 ownership correction is preserved.

## Proposed old -> new change
Old: a new request for 4 units with stock 10 is valid.
New: every newly created request must contain 1, 2 or 3 units and still fit current stock. Quantity 3 with stock 10 is accepted as PENDING; quantity 4 with stock 10 returns HTTP 400 and creates no request or stock change. Quantity 3 with stock 2 remains 409. This is a per-request cap, not an aggregate per-user quota.

Reason: introduce an explicit small per-request allocation policy for shared teaching equipment. This changes previously correct behavior; it is not another correction of Issue #20 or an unchanged Sprint 2/3 backlog feature.

## Preserved behavior / scope
- Existing PENDING/APPROVED requests for 4+ units remain visible, approvable when stock permits, and returnable by their owner; do not truncate historical quantities.
- New-request submission does not allocate stock; approval and return retain their transactional stock behavior.
- Keep role/ownership/state checks, 401/403/409 outcomes, reason-required rejection and inventory creation quantities unchanged.
- Enforce the new cap in the API and creation-specific domain path, with matching Thai UI guidance and max min(3, available). Do not put it in the shared availability helper used by historical approvals.
- No schema migration, new subsystem, secret/IAM/billing change is proposed.

## Before implementation
- [ ] Instructor/TA approval: approver name, date, exact approved rule and evidence link (PENDING).
- [ ] Versioned impact/SRS/Feature SDS/System SDS/AC/STS revisions and substantive teammate review on an exact contract commit (PENDING).
- [ ] Only after those gates: preserve a RED test for quantity 4 on the actual old implementation; then implement and show GREEN plus the existing regression suite.

## Delivery / evidence plan
Use a feature PR into staging, teammate review and passing CI, then a reviewed staging -> main release. Record actual SHA, image digest, revision and run, and check both the changed boundary and a preserved normal/access/history path. Refresh five dated metrics against the eventual maintained release. Until then readiness for the proposed maintenance scope is NOT READY.

Preparation artifacts will include the detailed impact table, planned boundary/historical-data cases, a v1.1 proposed contract, source-backed baseline metrics and a clearly marked preparation PDF. No RED/GREEN, TA approval or final release will be claimed before it exists.

---
**Comment by ploychanokimsu-lgtm, 2026-11-29T12:39:01Z (UTC)**

**Status update 2026-11-29 (ICT)**

- Instructor/TA approval: **not required** - the course staff told the class on 29 Nov 2026 that Lab 7 topics no longer need approval. Rule as stated above is the one implemented.
- Contract v1.1 committed before any code: `444d7eb` (SRS FR-03 + BR-08, Feature SDS, System SDS, AC-L7-01..06, STS TEST-L7-*, traceability, change request). Teammate review requested on PR #25.
- RED: `9831547` (tests only). Unit suite 13 pass / 1 fail - TEST-L7-U01 qty 4 'Missing expected rejection'. CI run 46263244026 fails on the same test.
- Implementation will be committed only after the contract review on PR #25.
