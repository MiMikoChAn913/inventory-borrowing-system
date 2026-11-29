# C-01 Received UAT report from ยอดนักบิด (sec131)

Received in chat by พวกพี่ชอบบิด (Team 2). This is the partner's message copied word for word.
Tested version: commit `d54664d`, revision `inventory-borrowing-00006-t9c`. Tested 2026-11-26 18:27-18:59 ICT.
Finding DEF-OUT-01 was triaged as Issue #20 (accepted defect, Minor). See report.md C.2 and D-1.

---

สวัสดีครับทีม **"พวกพี่ชอบบิด"** 🙏
จากทีม **"ยอดนักบิด" (`sec131`)** ส่งข้อมูลและผลการทดสอบ UAT เว็บของทีมคุณ (`https://inventory-borrowing-4bhkmkbela-as.a.run.app`) ตามแบบฟอร์มด้านล่างครับ:

**1️⃣ ข้อมูลสมาชิกทีม "ยอดนักบิด"**

- สมาชิกคนที่ 1: Pimchaya Suprateravarnit (@pimchayasupr-hash)
- สมาชิกคนที่ 2: Suphattra Kongsiriphat (@supa-gif173)

**2️⃣ ผลการทดสอบเว็บทีม "พวกพี่ชอบบิด" (Defect Report)**

- [x] พบ Defect (Minor / Low — 1 ข้อสังเกต; เคสหลักผ่านครบ)
- [ ] ไม่พบ Defect

- **Issue ID:** DEF-OUT-01 (จาก `UAT-06`)
- **สรุปปัญหา:** Endpoint POST /api/borrow-requests/:id/return ตรวจสอบสถานะคำขอ (`APPROVED`) ก่อนตรวจสอบความเป็นเจ้าของ (`borrowerId`)
- **Severity:** Low (Minor)
- **Steps to Reproduce:**
  1. ล็อกอินเป็น ACC-B1 ยืม Arduino kit (`UAT-sec131-06`) → ให้ ACC-C1 อนุมัติ → ACC-B1 กดคืนอุปกรณ์ (สถานะเป็น `RETURNED`)
  2. ล็อกอินเป็น ACC-B2 (`borrower2@example.test`)
  3. เรียก POST /api/borrow-requests/<ACC-B1-request-id>/return ผ่าน DevTools Console
- **Expected Result:** ตอบ 403 FORBIDDEN เพื่อไม่เปิดเผยสถานะของคำขอผู้อื่น
- **Actual Result:** GET /api/borrow-requests ของ ACC-B2 แยกข้อมูลได้ดี (`{"requests":[]}`) และไม่แก้ข้อมูลได้ แต่ POST .../return ตอบ 409 CONFLICT (`"Only an approved request can be returned."`) แทน 403 FORBIDDEN

**3️⃣ คำตัดสินสุดท้าย (Independent Acceptance)**

- **Independent Tester Name(s):** Pimchaya Suprateravarnit (`@pimchayasupr-hash`) & Suphattra Kongsiriphat (`@supa-gif173`) — Pair Testing
- **วันและเวลาที่ทดสอบ (ICT):** 2026-11-26 18:27–18:59 ICT
- **เวอร์ชันที่ทดสอบ:** Commit d54664d; Cloud Run Revision inventory-borrowing-00006-t9c; URL https://inventory-borrowing-4bhkmkbela-as.a.run.app

- [ ] Accepted
- [x] Accepted with minor limitations
- [ ] Not Accepted

**เงื่อนไข / ข้อจำกัด / ข้อสังเกตเพิ่มเติม:**
- `UAT-01`, `UAT-02`, `UAT-03`, `UAT-05`, UAT-06 ผ่านครบถ้วน (สิทธิ์ Role/Unauth `403`/`401`, การเช็คสต็อก และ validation `400`/`409` ทำงานถูกต้อง)
- UAT-04 ข้อ 1–3 ผ่าน (Private window history, double-return `409`, post-logout `401`) เหลือ **ข้อ 4 (Persistence หลัง Restart Cloud Run)** ที่ยังมีสถานะ BLOCKED รอทีมคุณ restart/redeploy แล้วแจ้ง revision ใหม่
- ข้อสังเกต `Low`: แนะนำให้ POST /api/borrow-requests/:id/return เช็ค ownership (`403`) ก่อนเช็ค status (`409`)

**4️⃣ ข้อมูล Cloud Run ของทีม "ยอดนักบิด" หลัง Restart**

- **Revision Name ปัจจุบัน:** sdb3eb069-00002-mct (ยังไม่ได้ restart ใหม่ตั้งแต่ส่งมอบวันที่ 22 พ.ย.)

รบกวนทีม **"พวกพี่ชอบบิด"** ส่ง **รายชื่อสมาชิกทีมคุณ** และ **ผลการทดสอบ + คำตัดสินต่อเว็บทีม "ยอดนักบิด"** (`https://sdb3eb069-4d7hbszvwq-as.a.run.app`, commit `e6aad26`, revision `sdb3eb069-00002-mct`) กลับมาให้เราด้วยนะครับ เพื่อปิดรายงาน Lab 6 เช่นกัน ขอบคุณครับ 🙏
