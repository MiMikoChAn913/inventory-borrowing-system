# Sprint 1 contract supplement v1.1 - Lab 7 proposal

**DRAFT / NOT ACTIVE.** Prepared 29 November 2026 before business-rule implementation. Instructor/TA approval and teammate review are both pending. The accepted v1.0 contract remains the current behavior.

Source: [CR-L7-01](../../labs/lab-07/change-request.md). Do not describe these proposed requirements as implemented.

## Assessed old/new SRS excerpt

| ID | Accepted v1.0 | Proposed v1.1 |
|---|---|---|
| FR-03 | A Borrower can submit a request for a positive available quantity with a purpose. | A Borrower can submit a new request for 1..3 units, subject to current availability, with a purpose. Submission does not allocate stock. |
| BR-01 | Request and inventory quantities are positive whole numbers. | Unchanged; do not apply the request-only cap to inventory quantities. |
| BR-08 (new) | No small per-request cap; API validates 1..1000. | New requests have a cap of 3. Excess quantity is HTTP 400 and has no data effect. Requests created before activation retain the old lifecycle. |

## F-03 Feature SDS excerpt (proposed)

Authenticate -> enforce Borrower role -> validate new-request input -> enforce creation cap -> check active item/current stock -> persist PENDING request. Request creation does not modify stock. Other entry points must use this service rule even when the UI is bypassed.

The creation-only cap must not be added to the generic positive/available-quantity validator shared with approval. Historical PENDING quantities above 3 remain approvable if current stock is sufficient. Return restores the stored historical quantity, once, after ownership and state checks.

## System SDS excerpt (proposed)

- UI: BorrowDialog describes the three-unit cap and uses max `min(3, availableQuantity)`.
- API: new-request quantities above 3 yield HTTP 400 with an explanatory error and no writes; existing error conventions and authorization order remain.
- Data: no new fields/constraints/migration. Keep historical request quantity/status/owner/time unchanged.
- Persistence: same Cloud SQL transactions for approval and return; no container-only state.
- Security: unauthenticated 401; non-Borrower creation 403; non-owner return 403; owner duplicate return 409.

## AC / STS revision

The complete proposed cases AC-L7-01..09 and TEST-L7-U01/I01..07/UI01, including exact inputs and old/new outcomes, are embedded in [CR-L7-01](../../labs/lab-07/change-request.md). Existing TEST-U01..04, TEST-I01..06, TEST-CI01 and TEST-SMOKE01 remain relevant; none are removed. New tests extend the suite and preserve the historical-quantity-4 path.

## Review record

| Event | State / evidence |
|---|---|
| v1.1 proposal authored | 29 November 2026; this preparation commit |
| Instructor/TA approval | PENDING; record approver/date/link |
| Teammate contract review before code | PENDING; record exact reviewed commit and substantive review |
| Canonical SRS/SDS/STS revision active | NOT ACTIVE; finalize and review before implementation |
| New-rule RED / implementation / GREEN | NOT STARTED |
