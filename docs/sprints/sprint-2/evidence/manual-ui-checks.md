# Sprint 2 manual UI checks (TEST-S2-M01, TEST-S2-M02) - local pre-deployment run

Tested version: `56228db` (head of PR #30), served locally on http://localhost:3100 against PostgreSQL 16, 2026-11-29 ~21:50 ICT.
Data: synthetic seed accounts (Demo Borrower, Demo Custodian). Two synthetic rows were inserted directly for the demo: an APPROVED Projector loan due 28 Nov (overdue) and a RETURN_REQUESTED Arduino kit loan (qty 2, stock 8/10).
These checks are repeated on the deployed candidate after the release; this file records the local run only.

| ID | AC | Role | Steps | Expected | Actual | Evidence |
|---|---|---|---|---|---|---|
| TEST-S2-M01a | AC-DUE-06 / AC-DUE-04 | Custodian | Log in; view dashboard | "เกินกำหนด" stat = 1; overdue panel lists Demo Borrower / Projector / 1 / 28 พ.ย. 2569 | As expected | S2-M01a-custodian-overdue-panel.jpg |
| TEST-S2-M01b | AC-DUE-06 | Borrower | Open borrow dialog for Arduino kit | Due-date picker "กำหนดคืน" defaults to today+7 (2026-12-06), hint "คืนได้ภายใน 14 วันนับจากวันนี้"; Lab 7 cap text still shown | As expected (min/max = today..today+14 set in `App.jsx`, enforced server-side by BR-09) | S2-M01b-borrower-due-date-picker.jpg |
| TEST-S2-M02a | AC-RET-06, AC-DUE-03 | Custodian | Scroll to request list | Projector row: "อนุมัติแล้ว" + red "เกินกำหนด" + red due date; Arduino row: "รอยืนยันการคืน" with "ยืนยันรับคืน" button | As expected | S2-M02a-custodian-before-confirm.jpg |
| TEST-S2-M02b | AC-RET-06, AC-RET-02 | Custodian | Click "ยืนยันรับคืน" | Notice "ยืนยันรับคืนแล้ว..."; row becomes "คืนแล้ว"; stock 8 -> 10 | As expected. DB: Arduino kit availableQuantity 10; request RETURNED, returnRequestedAt set, returnedAt 2026-11-29 13:49:58.896Z, returnConfirmedById set. Borrower catalogue then shows "ว่าง 10". | S2-M02b-custodian-after-confirm.jpg |
