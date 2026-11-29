# Part C - System-Level Software Design Specification

## Architecture

```mermaid
flowchart LR
  B[Browser / React] -->|HTTPS JSON + HttpOnly cookie| A[Express API]
  A -->|Prisma transactions| P[(PostgreSQL)]
  A --> H[Static React build]
  G[GitHub Actions] -->|WIF, image digest| R[Cloud Run]
  R -->|Cloud SQL connector| C[(Cloud SQL)]
  S[Secret Manager] --> R
```

The React client presents workflows and states. Express authenticates every protected request, validates input and invokes the domain service. Prisma owns persistence and transactions. Business rules that must remain valid for every client are enforced in the server domain/service layer and reinforced by database constraints.

In production, one container serves both the API and compiled React application. A separate Cloud Run job performs migrations and safe seed upserts before the service revision changes.

## Data model

```mermaid
erDiagram
  USER ||--o{ SESSION : owns
  USER ||--o{ BORROW_REQUEST : borrows
  USER o|--o{ BORROW_REQUEST : reviews
  ITEM ||--o{ BORROW_REQUEST : requested_for
  USER o|--o{ BORROW_REQUEST : confirms_return
  USER {
    uuid id PK
    string email UK
    string passwordHash
    enum role
  }
  ITEM {
    uuid id PK
    string name
    int totalQuantity
    int availableQuantity
    boolean active
  }
  BORROW_REQUEST {
    uuid id PK
    uuid borrowerId FK
    uuid itemId FK
    int quantity
    enum status
    string purpose
    datetime dueAt "S2 nullable"
    datetime returnRequestedAt "S2"
    datetime returnedAt "S2 confirmation time"
    uuid returnConfirmedById FK "S2"
  }
```

`availableQuantity` has a database check constraint from zero through `totalQuantity`. Approval decrements it in the same transaction that changes request status. *(v2.0, Sprint 2)* Return is two-step: the Borrower's report records `RETURN_REQUESTED` with no stock change; the Custodian's confirmation increments stock in the same transaction that records `RETURNED`, using a status-conditional update so stock is restored once. `overdue` and `returnedLate` are derived at read time from `dueAt` (end of the Bangkok due day) and are never stored. Migration `20261129000000_sprint2_due_return_confirmation` is additive; Sprint 1 rows keep NULLs.

Request states: `PENDING -> APPROVED | REJECTED`, `APPROVED -> RETURN_REQUESTED -> RETURNED`.

*(Sprint 3 F-09)* The utilization report is computed by the pure function `buildUtilizationReport` (`server/src/domain/reports.js`) from active items and their requests; no new table. *(Sprint 3 F-10, planned)* `BorrowEvent` append-only table written inside each transition's transaction.

## UI conventions

- Login is the only unauthenticated screen.
- Borrowers see stock cards and only their own request history.
- Custodians see all requests and the add-item form.
- *(Sprint 2)* The borrow dialog has a required due-date picker (today..today+14, default +7). Request rows show the due date, "เกินกำหนด" / "คืนช้า" badges and the `RETURN_REQUESTED` label "รอยืนยันการคืน". Custodians get a "ยืนยันรับคืน" button, an overdue stat and an overdue panel.
- *(Sprint 3)* Catalogue search box (debounced) for both roles; Custodian utilization table.
- Loading, empty, success, validation and server-error states are visible.
- *(v1.1)* The borrow dialog states the 3-unit cap and sets the quantity input max to min(3, available).
- Destructive-looking decisions use clear labels and recorded reasons.
- Layout adapts from mobile to desktop; labels are associated with controls.

## API conventions

- JSON request/response bodies under `/api`.
- Errors use `{ "error": { "code": "...", "message": "..." } }`.
- *(v1.1)* POST `/api/borrow-requests` with `quantity` above 3 returns 400 `BAD_REQUEST` ("A new request may contain at most 3 units.") with no write. The request schema keeps its 1..1000 integer check; the cap is a domain rule in the service so every caller is covered.
- *(Sprint 2)* POST `/api/borrow-requests` requires `dueDate` (`YYYY-MM-DD`). Create check order: 401 -> 403 -> 400 schema -> 400 cap (BR-08) -> 400 due-date window (BR-09) -> 404 -> 409. Every request object includes derived `overdue` and `returnedLate`.
- Validation errors return 400, unauthenticated returns 401, forbidden returns 403, missing resources return 404 and rule conflicts return 409.
- `GET /api/health` checks the process; `GET /api/ready` queries PostgreSQL.

| Method and path | Borrower | Custodian | Purpose |
|---|:---:|:---:|---|
| POST `/api/auth/login` | Public | Public | Create session |
| GET `/api/auth/me` | ✓ | ✓ | Current identity |
| POST `/api/auth/logout` | ✓ | ✓ | Invalidate session |
| GET `/api/items` | ✓ | ✓ | List inventory |
| POST `/api/items` | - | ✓ | Add inventory |
| GET `/api/borrow-requests` | Own | All | List requests |
| POST `/api/borrow-requests` | ✓ | - | Create request |
| POST `/api/borrow-requests/:id/approve` | - | ✓ | Approve pending request |
| POST `/api/borrow-requests/:id/reject` | - | ✓ | Reject with reason |
| POST `/api/borrow-requests/:id/return` | Own | - | *(v2.0)* Report return: `APPROVED -> RETURN_REQUESTED`, no stock change |
| POST `/api/borrow-requests/:id/confirm-return` | - | ✓ | *(S2)* Confirm receipt: `RETURN_REQUESTED -> RETURNED`, restore stock |
| GET `/api/borrow-requests/overdue` | - | ✓ | *(S2)* Overdue loans, oldest due first |
| GET `/api/items?q=` | ✓ | ✓ | *(S3)* Search active items (max 100 chars) |
| GET `/api/reports/utilization` | - | ✓ | *(S3)* Utilization report |
| GET `/api/reports/utilization.csv` | - | ✓ | *(S3, planned)* CSV export |
| GET `/api/borrow-requests/:id/events` | Own | All | *(S3 F-10, planned)* Audit history |

## Authentication and secrets

Passwords are hashed with bcrypt. Login returns a random opaque token only in an `HttpOnly`, `SameSite=Lax` cookie; only its SHA-256 hash is stored. Production enables the `Secure` cookie flag. Logout deletes the stored session. Role and ownership are resolved from the server-side session, never from a client parameter.

Every setting is an environment variable documented in `.env.example` or the Lab 5 deployment document. Runtime secrets live in Secret Manager. GitHub authenticates to GCP with Workload Identity Federation, not a service-account JSON key.

## Change history

| Version | Date | Change | Source |
|---|---|---|---|
| 1.0 | 2026-11-10 | Sprint 1 baseline | Sprint 1 release |
| 1.1 | 2026-11-29 | 3-unit creation cap | CR-L7-01, Issue #23 |
| 2.0 | 2026-11-29 | Due dates/overdue, two-step return, new columns/status, new endpoints | Sprint 2, Issues #26/#27 |
| 2.1 | 2026-11-29 | Search, utilization report; planned audit table and CSV | Sprint 3, Issues #28/#29 |
