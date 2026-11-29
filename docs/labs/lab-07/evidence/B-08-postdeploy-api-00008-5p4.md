# B-08 Post-deployment checks on the live release

Release: main `3466cce` (tree = `714caa9`), Cloud Run revision `inventory-borrowing-00008-5p4`, Deploy demo run 46267502548.
URL: https://inventory-borrowing-4bhkmkbela-as.a.run.app. Synthetic seeded accounts only; passwords are not recorded.
Method: signed in in Chrome as ACC-B1 (`borrower@example.test`, Borrower); requests sent with `fetch` from the page using that session cookie (direct API, bypassing the UI form). Item: Arduino kit `50e1457b-3152-4105-a725-be501a59b8b0`, total 10.

| ID | Time (ICT) | Action | Expected | Actual | Result |
|---|---|---|---|---|---|
| P-01 | 20:34:06 | Public: GET /api/health, /api/ready, /api/items with no session; POST /api/borrow-requests qty 4 with no session | 200, 200, 401, 401 | 200, 200, 401, 401 (`UNAUTHENTICATED`) | PASS |
| P-02 | 20:33:38 | Borrower POST request qty 4 (stock 8) | 400, no request, stock 8 | **400** `BAD_REQUEST` "A new request may contain at most 3 units."; own requests 7 -> 7; stock 8 | PASS (changed behaviour) |
| P-03 | 20:33:38 | Borrower POST request qty 3 (stock 8) | 201 PENDING, stock unchanged | **201** PENDING, quantity 3, id `51e6c904-42bb-4c66-8aef-7f15982520d3`; own requests 7 -> 8; stock 8 | PASS (boundary accepted) |
| P-04 | 20:33:38 | Borrower POST /api/items | 403 | **403** `FORBIDDEN` | PASS (preserved role guard) |
| P-05 | 20:33:38 | Borrower GET /api/borrow-requests | only own requests | 8 requests, all `borrower@example.test` | PASS (preserved isolation) |
| P-06 | 20:32 | UI (manual, Chrome): open Arduino kit borrow dialog, enter 4, press ส่งคำขอ | cap message, max 3, not submitted | Dialog shows `ขอยืมได้ครั้งละไม่เกิน 3 ชิ้น`; input min 1 max 3; browser blocks submit "Value must be less than or equal to 3." Screenshot B-07 | PASS |
| P-07 | 20:34:58 | Signed in as ACC-C1 (Custodian): approve the P-03 request (qty 3) | 200 APPROVED, stock 8 -> 5 | **200** APPROVED; stock 8 -> **5** | PASS (approval allocation preserved) |
| P-08 | 20:34:58 | Custodian approves the same request again | 409 | **409** "Only a pending request can be reviewed." | PASS (state rule preserved) |
| P-09 | 20:34:58 | Custodian POST borrow request | 403 | **403** | PASS (role guard preserved) |
| P-10 | 20:37:13 | Signed in again as ACC-B1: return the approved qty-3 request | 200 RETURNED, stock 5 -> 8 | **200** RETURNED; stock 5 -> **8** | PASS (return restores stock) |
| P-11 | 20:37:13 | Return the same request again | 409, stock unchanged | **409** "Only an approved request can be returned."; stock 8 | PASS (exactly-once return) |

Raw response for P-02:
```json
{"error":{"code":"BAD_REQUEST","message":"A new request may contain at most 3 units."}}
```
