# Part E - Sprint 1 Software Test Specification

| Test ID | AC | Level | Preconditions/input | Action | Expected result |
|---|---|---|---|---|---|
| TEST-U01 | AC-BR-02 | Unit | Quantity 0, -1, 1.5 or NaN | Validate request quantity | `BAD_REQUEST` for every invalid value. |
| TEST-U02 | AC-BR-03 | Unit | Available 1; request 2 | Validate availability | `CONFLICT`; caller cannot approve. |
| TEST-U03 | AC-BR-04 | Unit | Status `APPROVED` | Assert pending transition | `CONFLICT`. |
| TEST-U04 | AC-BR-05 | Unit | Request owner A; current user B | Assert request ownership | `FORBIDDEN`. |
| TEST-I01 | AC-AUTH-01 | API/DB integration | No session | GET `/api/items` | 401, no items returned. |
| TEST-I02 | AC-AUTH-02 | API/DB integration | Seeded users | Login with invalid and valid passwords | Invalid 401; valid session cookie is HttpOnly. |
| TEST-I03 | AC-AUTH-03 | API/DB integration | Borrower session | POST `/api/items` | 403 and no item created. |
| TEST-I04 | AC-BR-01,04,05; AC-PERSIST-01 | API/DB integration | Item quantity 2; both roles signed in | Request 1, approve, return, query DB | States persist; stock 2→1→2. |
| TEST-I05 | AC-BR-03 | API/DB integration | Pending request 2; current stock reduced to 1 | Approve request | 409; stock remains 1. |
| TEST-I06 | AC-AUTH-04 | API/DB integration | Valid Borrower session | Logout then GET `/api/auth/me` | 204 then 401. |
| TEST-L7-U01 | AC-L7-01, AC-L7-02 | Unit (service, stubbed DB) | Item stock 10 | `create` with quantity 3, then 4 | 3 stored as request; 4 throws `BAD_REQUEST`, no `create` call. *(v1.1)* |
| TEST-L7-U02 | AC-L7-03 | Unit (service, stubbed DB) | Item stock 2 | `create` with quantity 3 | `CONFLICT`; nothing stored. *(v1.1)* |
| TEST-L7-U03 | AC-L7-04 | Unit | Available 10; stored quantity 4 | `assertAvailableQuantity(10, 4)` (approval path) | No error: cap not applied to approval. *(v1.1)* |
| TEST-L7-I01 | AC-L7-01, AC-L7-02, AC-L7-03 | API/DB integration | Borrower; item stock 10, then item stock 2 | POST request qty 3, qty 4; qty 3 on stock 2 | 201 PENDING; 400 with no new row and stock 10; 409. *(v1.1)* |
| TEST-L7-I02 | AC-L7-04 | API/DB integration | Historical PENDING qty 4 inserted directly in DB (pre-v1.1 data) | Custodian approves; other borrower returns; owner returns | 200 stock 10->6; 403; 200 stock 6->10. *(v1.1)* |
| TEST-L7-I03 | AC-L7-05 | API/DB integration | Custodian session; no session | POST request qty 4 | 403; 401; no row stored. *(v1.1)* |
| TEST-L7-I04 | AC-L7-05 | API/DB integration | Custodian session | POST `/api/items` with `totalQuantity` 10 | 201; response and DB have total 10 and available 10 (inventory not capped). *(v1.1, added after contract review P2)* |
| TEST-L7-M01 | AC-L7-06 | Manual UI (deployed) | Borrower; item with stock >= 4 | Open borrow dialog | Message `ขอยืมได้ครั้งละไม่เกิน 3 ชิ้น`; input max 3. *(v1.1)* |
| TEST-CI01 | AC-BUILD-01 | Build/system | Clean GitHub runner and PostgreSQL service | Install, migrate, test, build, Docker build | Required `test-and-docker` job passes. |
| TEST-SMOKE01 | AC-OPS-01 | Live smoke | Deployed Cloud Run URL | Check health, readiness, HTML and optional login/items | All configured checks return expected values. |

Version 1.1 (2026-11-29, CR-L7-01 / Issue #23) adds the TEST-L7 rows. TEST-U01..04 and TEST-I01..06 are unchanged and stay in the regression suite; TEST-I04/I05 use quantities 1 and 2, which stay valid under v1.1.

Actual local/CI results must be recorded with the tested commit in the submission evidence. The committed tests are the executable source of truth; this table is the planned contract.
