# Lab 7 - preparation status and release readiness

Team TH-039 พวกพี่ชอบบิด, section 1. Snapshot 29 November 2026 (ICT).

**NOT READY for the proposed maintained Sprint 1 scope.** The baseline is deployed and has repository-recorded partner acceptance. The proposed three-unit creation limit is not approved, implemented or deployed. No RED/GREEN, contract review or maintenance-release acceptance is claimed.

## Versions and independent baseline

| Stage | Commit / revision | Evidence |
|---|---|---|
| Original Sprint 1/Lab 5 release | `d54664d847e7ccd5b1419d1e86870c6bf6c09a0d` / originally 00004-smh, redeployed as 00005-wlk/00006-t9c | Existing Lab 5 release history |
| Lab 6 correction | RED `f8bab51`, GREEN `f854ea5`, PR #21 into staging, PR #22 into main | Issue #20 / substantive teammate reviews |
| Accepted Sprint 1 / actual pre-change main | `7a737a44a38eb9334fa11f28202bbb878967a95e` / `inventory-borrowing-00007-kxx` | Deploy run 46029433147; partner acceptance recorded 29 Nov 15:32-15:33 ICT |
| Preparation branch base | `de4ff936b11a66c116ba2656993fbdd61761623f` | Same Git tree as accepted main; release merge explains SHA difference |
| Lab 7 contract / test / code / main release | NOT STARTED / NOT RELEASED | Await approval gates; preserve actual future commits |

Baseline acceptance source: [partner record at PR #18 commit 665e443](https://github.com/MiMikoChAn913/inventory-borrowing-system/blob/665e4435783c3cec0bc5f992566ef59877d4afa1/docs/labs/lab-06/evidence/D-02-partner-retest-acceptance.md). Testers recorded there are Pimchaya Suprateravarnit (67070505223) and Suphattra Kongsiriphat (67070505228), team ยอดนักบิด. This reference supports baseline selection; it does not assert that the entire Lab 6 submission has been merged or graded.

## D-01 Readiness checklist

| Item | Actual state | Owner / next action |
|---|---|---|
| Instructor/TA approval | PENDING; no approved topic supplied | Natsumi sends the prepared request and retains approver/date/evidence |
| Impact/contract proposal | Draft v0.1 and v1.1 supplement prepared before code | Ploychanok reviews after TA scope is confirmed |
| New-rule RED/GREEN | NOT RUN; no implementation | Natsumi preserves actual test-first history after approval/review |
| Existing baseline automated tests | 10 unit + 6 PostgreSQL tests pass, 0 fail/skip, release 7a737a4 | Preserve these plus new cases; refresh on maintenance release |
| User-facing new/preserved checks | NOT RUN on a changed release | Both members record changed boundary and preserved domain/access path after deploy |
| Baseline UAT defect #20 | Closed; Minor; fix/release and partner retest recorded | Keep ownership regression; no unresolved Critical/Major found in scoped tracker snapshot |
| New maintenance defect status | Not evaluated: no maintenance release exists | Classify actual findings; do not infer defect-free status from no implementation |
| Deployment/smoke | Existing run 46029433147 passed; no new maintenance deploy | Record new SHA/digest/revision after reviewed main release |
| Configuration/secrets | No proposed secret/config/IAM/billing change; no credentials in this preparation | Review staged diff; retain existing WIF/Secret Manager process |
| Documentation/run instructions | Proposal and baseline metrics prepared; active SRS/SDS/STS still v1.0 | Finalize reviewed v1.1 before code, complete Parts A-D after release |
| Final submission | DRAFT preparation only | Keep approval/review/deployment gaps visible; submit one self-contained PDF |

## D-02 Technical debt (separate from defects)

| Item / review basis | Impact | Priority | Disposition |
|---|---|---|---|
| STS table still lists baseline rule tests but does not name the four added Issue #20 service regression cases | Future maintenance readers may miss ownership-before-state coverage although executable tests exist | Medium | Update STS traceability before the maintenance implementation; Ploychanok reviews |
| UI and server can express quantity limits in different places | Future policy changes can drift between browser guidance and server enforcement | Medium | Keep one clearly named server creation rule, align UI guidance, and add boundary/API checks; review both in the same CR |
| Main's Lab 5 deployment document is a historical snapshot; later evidence PR #19 remains open | Readers may mistake an old revision for the current runtime | Low | Preserve history and add a dated maintenance deployment record instead of overwriting old evidence |

No new product defect was reproduced during this preparation; this is not a comprehensive defect-free claim.

## D-03 Retrospective draft (team must review before final submission)

- **What helped:** Issue #20 retained a test-only RED commit, a separate fix and reviewed release; the same evidence let us verify the baseline without changing the live service.
- **What hurt:** Required traceability is spread across unmerged documentation PRs and historical deployment records, so identifying the accepted version required checking multiple sources.
- **What will change:** Before the maintenance implementation, record one approved CR and reviewed contract version; before Final Delivery, have Ploychanok reconcile STS and the current release table against CI and partner evidence.

## Contributions and AI use

| Member | Recorded preparation contribution | Outstanding role |
|---|---|---|
| Natsumi Takagi - 67070505202 - MiMikoChAn913 | Supervised Codex preparation of the proposal, source collection and readiness draft | Obtain TA approval, supervise approved tests/change and preserve evidence |
| Ploychanok Imsuwan - 67070505205 - ploychanokimsu-lgtm | Existing baseline fix/release authorship is linked in history; no new Lab 7 review is claimed | Review the revised contract before implementation and the change before release |

Codex assisted with reading the handout, checking repository history, drafting a proposed rule/impact analysis and collecting dated GitHub metrics. The student explicitly reported no approved topic; no instructor approval, teammate review, new-rule execution, implementation, release or sign-off has been invented. Both members must verify the draft and perform their recorded work before final submission.

Known limits: baseline partner acceptance is a copied message recorded by the Product Team in PR #18; this agent did not contact the partner or issue an acceptance decision. The metrics use one dated baseline window and must be refreshed against the eventual maintenance release. Instructor/TA approval and teammate contract review are still external dependencies.
