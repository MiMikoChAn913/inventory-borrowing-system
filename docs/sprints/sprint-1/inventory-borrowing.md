# Part E - Sprint 1 Engineering Contract

## Contract identity

- Features: F-01 through F-06
- Linked requirements: FR-01..07, BR-01..08 and NFR-01..05
- Actors: Borrower and Custodian
- Version: 1.1 (2026-11-29, CR-L7-01 / Issue #23). 1.0 was the baseline created with the implementation; future contract changes must be committed visibly rather than overwriting history. See "Change log" at the end.

## Normal workflow

1. Borrower logs in and retrieves the inventory catalogue.
2. Borrower selects an available item, a quantity of 1-3 units (v1.1) within available stock, and a purpose.
3. Server records a `PENDING` request without decrementing stock.
4. Custodian logs in, views the request and approves it.
5. In one database transaction, the server verifies current stock, decrements it and records `APPROVED` with reviewer/time.
6. Borrower retrieves the approved request and reports the return.
7. In one transaction, the server restores stock and records `RETURNED`.

## Failure and boundary behavior

- Invalid credentials do not create a session.
- Missing/expired sessions cannot access protected endpoints.
- Borrowers cannot add inventory or review requests.
- Custodians cannot submit borrower requests.
- Zero, fractional, negative or excessive quantities are rejected.
- *(v1.1)* A new request for more than 3 units is rejected with 400 and nothing is stored, even when stock is sufficient. Check order on create: authenticate (401) -> Borrower role (403) -> input validation (400) -> 3-unit creation cap (400) -> active item (404) -> current stock (409) -> store `PENDING`. The cap is a creation-only rule (`assertWithinRequestCap`); it is **not** added to `assertAvailableQuantity`, which approval also uses.
- *(v1.1)* Requests stored before v1.1 with 4 or more units are not truncated or rejected: approval and return use the stored quantity under the unchanged BR-02/03/05/06 rules. No data migration.
- An already reviewed request cannot be reviewed again.
- Another borrower cannot view or return a request they do not own.
- Rejection without a reason is rejected.

## Acceptance criteria

| ID | Observable expected outcome |
|---|---|
| AC-AUTH-01 | An unauthenticated request to a protected endpoint receives 401 and no private data. |
| AC-AUTH-02 | Valid seeded credentials create a server-side session; invalid credentials receive 401. |
| AC-AUTH-03 | A role-forbidden operation receives 403 even if called directly through the API. |
| AC-AUTH-04 | Logout deletes the session, and its cookie no longer authorizes `/api/auth/me`. |
| AC-INV-01 | Authenticated users see active items with total and available quantities. |
| AC-INV-02 | A Custodian can add positive stock; a Borrower cannot. |
| AC-BR-01 | *(v1.1)* A Borrower can create a request of 1-3 units within currently available stock. *(v1.0: "a positive request within currently available stock".)* |
| AC-BR-02 | Zero, negative, fractional or malformed quantities are rejected and nothing is stored. |
| AC-BR-03 | Approval fails when current stock is insufficient and stock remains unchanged. |
| AC-BR-04 | A Custodian can approve or reject only `PENDING` requests; rejection records a reason. |
| AC-BR-05 | Only the owning Borrower can return an `APPROVED` request; stock is restored exactly once. |
| AC-BR-06 | A Borrower list contains only that Borrower's requests; Custodian list contains all requests. |
| AC-L7-01 | *(v1.1)* Stock 10, quantity 3 -> 201 `PENDING`; stock still 10 (boundary, accepted). |
| AC-L7-02 | *(v1.1)* Stock 10, quantity 4 -> 400 `BAD_REQUEST`; no request stored; stock still 10 (boundary, rejected). |
| AC-L7-03 | *(v1.1)* Stock 2, quantity 3 -> still 409 (stock check unchanged); no request stored. |
| AC-L7-04 | *(v1.1)* A request stored with quantity 4 before the change can still be approved (10 -> 6) and returned by its owner (6 -> 10); non-owner return stays 403. |
| AC-L7-05 | *(v1.1)* Custodian submitting a request gets 403 and unauthenticated gets 401, also for quantity 4 (guards run before the cap). Inventory creation with quantity 10 is not capped. |
| AC-L7-06 | *(v1.1)* The borrow dialog shows `ขอยืมได้ครั้งละไม่เกิน 3 ชิ้น` and limits the input to min(3, available). |
| AC-PERSIST-01 | A completed request and its stock values are retrievable from PostgreSQL after process/container restart. |
| AC-BUILD-01 | Clean locked install, tests, production build and Docker build all pass. |
| AC-OPS-01 | Live health, database readiness and HTML smoke checks pass. |

## Change log

| Version | Date | Change | Reviewed |
|---|---|---|---|
| 1.0 | 2026-11-10 | Baseline | Sprint 1 PR review |
| 1.1 | 2026-11-29 | FR-03 / BR-08 3-unit creation cap; AC-BR-01 revised; AC-L7-01..06 added; failure order and historical-data rule added | Natsumi Takagi on PR (contract commit, before code) |

## Product Definition of Done

- Required behavior and backend authorization are implemented.
- Planned unit and PostgreSQL integration tests pass on the release commit.
- Production client and server build successfully; Docker image builds from a clean clone.
- Feature work has a labelled Issue, feature branch and teammate-reviewed PR into `staging`.
- The release PR from `staging` into `main` passes the required CI check.
- README, `.env.example`, migrations, seed and engineering documents match the release.
- Known incomplete work and failed/skipped tests are disclosed.
- No secret or real personal data appears in Git, logs, screenshots or the submitted PDF.
