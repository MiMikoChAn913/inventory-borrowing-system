# PR #25 reviews

## MiMikoChAn913 - COMMENTED - 2026-11-29T13:06:07Z (UTC) - commit 9831547

Pre-implementation contract review completed with Codex assistance for contract commit 444d7ebce05a2f36b772b3c2447912d7933f23e7, at current RED head 98315472284a3a8999a06d5d92022ec6ecb7ce30.

Checked the old/new FR-03 and BR-08, SRS/Feature SDS/System SDS impact, and AC-L7-01..06 -> STS mapping: quantity 3 with stock 10 remains accepted/PENDING without stock allocation; quantity 4 becomes 400 BAD_REQUEST/no writes; quantity 3 on stock 2 remains 409. The creation-only service check keeps the shared availability helper and historical quantity-4 approval/return behavior intact. Authentication/role guards remain before the cap, and the Issue #20 ownership-before-state behavior must stay unchanged.

Verified the two-commit order (docs then tests), and confirmed server/src and client/src are identical to accepted main 7a737a4. Re-ran the unit suite locally: 14 tests, 13 pass, 1 fail, 0 skipped, with the intended 'Missing expected rejection' on quantity 4. Independently checked CI run 46263244026: the same RED result. CI stops at unit failure, so integration, production build and Docker GREEN are not yet established.

Please address the inline AC-L7-05 inventory-regression coverage gap before final GREEN/merge. The contract has now received substantive teammate review; implementation can follow in a separate commit while retaining the real RED commit. This COMMENT is contract-stage feedback, not final approval to merge the failing PR. After implementation, retain full unit/PostgreSQL regression and build results, deployed UI/changed/preserved checks, release identifiers, refreshed metrics and the final Parts A-D PDF.

The supplied instructor amendment waives TA approval but retains the nontrivial-change condition; make the policy rationale and historical-data/preserved-behavior impact explicit in the final report.

## MiMikoChAn913 - APPROVED - 2026-11-29T13:17:00Z (UTC) - commit 714caa9

Implementation review completed with Codex assistance at 714caa985dd8dd0d65b15190e1a44011c2a3e322. Approved for integration into staging; no further blocking implementation findings.

Verified that the creation-only assertWithinRequestCap runs after positive-quantity validation and before item/stock access. Quantity 3 remains valid, quantity 4 returns BAD_REQUEST/400 without writes, and quantity 3 with stock 2 retains CONFLICT/409. The shared availability helper, approval/return paths, API role/ownership guards and inventory schema are unchanged, preserving legacy quantity-4 approval/return and the Issue #20 ownership-before-state regression. The dialog now shows the Thai three-unit guidance and max=min(3, available).

My previous P2 is addressed by test-only commit 2693e7d: TEST-L7-I04 uses an authenticated Custodian POST /api/items with totalQuantity 10 and asserts 201 plus response/database totalQuantity=10 and availableQuantity=10; the STS row is updated. Resolved that review thread after checking the code and passing CI case.

Re-ran all local unit tests: 14/14 pass, 0 fail/skip. Independently inspected CI run 46265903964 for this head: 14/14 unit and 10/10 PostgreSQL integration tests pass, 0 fail/skip, with production build, deployment-script checks and Docker build successful. Existing baseline tests remain intact. Contract review precedes the separate implementation commit and the original meaningful RED commit is preserved.

This approval covers the PR implementation and CI. Main release review, deployment/public changed-and-preserved UI checks, actual release identifiers, refreshed metrics and the final Parts A-D PDF remain subsequent Lab 7 delivery evidence; no deployed acceptance is claimed.

### Inline comment by MiMikoChAn913 on `docs/sprints/sprint-1/sts.md`, 2026-11-29T13:06:07Z (UTC)

[P2] Add the positive inventory case required by AC-L7-05. This STS row only tests request guards (Custodian 403 / anonymous 401), while the referenced existing TEST-I03 only verifies that a Borrower cannot create an item. No test sends Custodian POST /api/items with totalQuantity: 10; the new stock fixtures bypass that API via Prisma. A mistakenly shared three-unit cap on inventory could therefore pass these tests despite violating BR-08/AC-L7-05. Add that authenticated API regression, assert 201 and totalQuantity/availableQuantity both 10, and update the STS mapping before final GREEN/merge.
