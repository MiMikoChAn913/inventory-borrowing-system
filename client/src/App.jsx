import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { api } from "./api.js";

const statusLabel = {
  PENDING: "รอตรวจสอบ",
  APPROVED: "อนุมัติแล้ว",
  REJECTED: "ไม่อนุมัติ",
  RETURN_REQUESTED: "รอยืนยันการคืน",
  RETURNED: "คืนแล้ว",
};

const formatDate = (value) =>
  new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const formatDay = (value) =>
  new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" }).format(new Date(value));

// Sprint 2 F-07: Bangkok calendar date offset by whole days, as YYYY-MM-DD (server is authoritative).
const MAX_LOAN_DAYS = 14;
const bangkokDate = (offsetDays = 0) =>
  new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function Notice({ notice, onClose }) {
  if (!notice) return null;
  return (
    <div className={`notice notice--${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
      <span>{notice.message}</span>
      <button className="icon-button" onClick={onClose} aria-label="ปิดข้อความ">×</button>
    </div>
  );
}

function Login({ onLogin, busy }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (event) => {
    event.preventDefault();
    onLogin(email, password);
  };

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-label="เกี่ยวกับระบบ">
        <div className="brand-mark" aria-hidden="true">B</div>
        <p className="eyebrow">CPE 334 · TEAM พวกพี่ชอบบิด</p>
        <h1>ทุกการยืม<br />ตรวจสอบได้</h1>
        <p className="auth-copy">
          BorrowBox ช่วยให้ผู้ยืมส่งคำขอ และผู้ดูแลคลังอนุมัติ ติดตาม และตรวจสอบจำนวนอุปกรณ์ได้จากที่เดียว
        </p>
        <div className="flow-line" aria-label="ขั้นตอนการใช้งาน">
          <span>เลือกอุปกรณ์</span><i>→</i><span>ส่งคำขอ</span><i>→</i><span>อนุมัติ</span><i>→</i><span>คืน</span>
        </div>
      </section>
      <section className="auth-panel">
        <div className="login-card">
          <p className="eyebrow">ยินดีต้อนรับ</p>
          <h2>เข้าสู่ระบบ</h2>
          <p className="muted">ใช้บัญชีทดสอบที่สร้างจากคำสั่ง seed ของทีม</p>
          <form onSubmit={submit} className="form-stack">
            <label>
              อีเมล
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                placeholder="name@example.com"
                required
              />
            </label>
            <label>
              รหัสผ่าน
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                minLength={8}
                required
              />
            </label>
            <button className="button button--primary button--wide" disabled={busy}>
              {busy ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
            </button>
          </form>
          <p className="security-note">ข้อมูลบัญชีและ session ถูกตรวจสอบโดย backend ไม่ได้เลือกบทบาทจากหน้าเว็บ</p>
        </div>
      </section>
    </main>
  );
}

function ItemCard({ item, onBorrow }) {
  const available = item.availableQuantity > 0;
  return (
    <article className="item-card">
      <div className="item-card__top">
        <div className="item-glyph" aria-hidden="true">{item.name.slice(0, 1).toUpperCase()}</div>
        <span className={`availability ${available ? "availability--yes" : "availability--no"}`}>
          {available ? `ว่าง ${item.availableQuantity}` : "ไม่ว่าง"}
        </span>
      </div>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <div className="item-card__footer">
        <span>ทั้งหมด {item.totalQuantity} ชิ้น</span>
        {onBorrow && (
          <button className="button button--small" onClick={() => onBorrow(item)} disabled={!available}>
            ขอยืม
          </button>
        )}
      </div>
    </article>
  );
}

function RequestHistory({ requestId }) {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api.requestEvents(requestId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setEvents(result.events);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      });
    return () => controller.abort();
  }, [requestId]);

  if (error) return <p className="action-error" role="alert">เปิดประวัติคำขอไม่ได้: {error}</p>;
  if (!events) return <p role="status">กำลังโหลดประวัติ…</p>;
  if (!events.length) return <p role="status">ยังไม่มีประวัติที่บันทึกไว้</p>;

  return (
    <ol className="request-history__list" aria-label="เหตุการณ์จากเก่าไปใหม่">
      {events.map((event) => (
        <li key={event.id}>
          <span>
            {event.fromStatus ? `${statusLabel[event.fromStatus]} → ${statusLabel[event.toStatus]}` : `ส่งคำขอ · ${statusLabel[event.toStatus]}`}
          </span>
          <small>
            <time dateTime={event.createdAt}>{formatDate(event.createdAt)}</time>
            {` · ผู้ดำเนินการ ${event.actorDisplayName ?? event.actorId}`}
          </small>
        </li>
      ))}
    </ol>
  );
}

function RequestRow({ request, role, onApprove, onReject, onReturn, onConfirmReturn, busy }) {
  const [showHistory, setShowHistory] = useState(false);
  const historyId = useId();

  return (
    <article className="request-row">
      <div className="request-row__main">
        <div className="request-row__title">
          <h3>{request.item.name}</h3>
          <span className={`status status--${request.status.toLowerCase()}`}>{statusLabel[request.status]}</span>
          {request.overdue && <span className="status status--overdue">เกินกำหนด</span>}
          {request.returnedLate && <span className="status status--late">คืนช้า</span>}
        </div>
        <p>{request.purpose}</p>
        <div className="request-meta">
          <span>จำนวน {request.quantity}</span>
          <span>{formatDate(request.requestedAt)}</span>
          {request.dueAt && <span className={request.overdue ? "due due--overdue" : "due"}>กำหนดคืน {formatDay(request.dueAt)}</span>}
          {role === "CUSTODIAN" && <span>ผู้ยืม: {request.borrower.displayName}</span>}
        </div>
        {request.rejectionReason && <p className="rejection">เหตุผล: {request.rejectionReason}</p>}
      </div>
      <div className="request-actions">
        {role === "CUSTODIAN" && request.status === "PENDING" && (
          <>
            <button className="button button--approve" disabled={busy} onClick={() => onApprove(request.id)}>อนุมัติ</button>
            <button className="button button--ghost-danger" disabled={busy} onClick={() => onReject(request)}>ปฏิเสธ</button>
          </>
        )}
        {role === "BORROWER" && request.status === "APPROVED" && (
          <button className="button button--secondary" disabled={busy} onClick={() => onReturn(request.id)}>แจ้งคืนอุปกรณ์</button>
        )}
        {role === "CUSTODIAN" && request.status === "RETURN_REQUESTED" && (
          <button className="button button--approve" disabled={busy} onClick={() => onConfirmReturn(request.id)}>ยืนยันรับคืน</button>
        )}
        <button
          className="button button--secondary"
          aria-expanded={showHistory}
          aria-controls={historyId}
          onClick={() => setShowHistory((open) => !open)}
        >
          {showHistory ? "ปิดประวัติ" : "ดูประวัติ"}
        </button>
      </div>
      <section id={historyId} className="request-history" aria-label={`ประวัติคำขอ ${request.item.name}`} hidden={!showHistory}>
        {showHistory && <RequestHistory key={request.status} requestId={request.id} />}
      </section>
    </article>
  );
}

// BR-08 (contract v1.1): the API enforces the cap; the dialog only guides the user.
const MAX_NEW_REQUEST_QUANTITY = 3;

function BorrowDialog({ item, onClose, onSubmit, busy }) {
  const [quantity, setQuantity] = useState(1);
  const [purpose, setPurpose] = useState("");
  const [dueDate, setDueDate] = useState(() => bangkokDate(7));
  if (!item) return null;

  const submit = (event) => {
    event.preventDefault();
    onSubmit({ itemId: item.id, quantity: Number(quantity), purpose, dueDate });
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="borrow-title">
        <button className="modal-close" onClick={onClose} aria-label="ปิด">×</button>
        <p className="eyebrow">คำขอยืมใหม่</p>
        <h2 id="borrow-title">{item.name}</h2>
        <p className="muted">มีให้ยืม {item.availableQuantity} จากทั้งหมด {item.totalQuantity} ชิ้น</p>
        <p className="muted">ขอยืมได้ครั้งละไม่เกิน {MAX_NEW_REQUEST_QUANTITY} ชิ้น</p>
        <form onSubmit={submit} className="form-stack">
          <label>
            จำนวน
            <input type="number" min="1" max={Math.min(MAX_NEW_REQUEST_QUANTITY, item.availableQuantity)} value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
          </label>
          <label>
            กำหนดคืน
            <input type="date" min={bangkokDate(0)} max={bangkokDate(MAX_LOAN_DAYS)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} required />
            <small className="muted">คืนได้ภายใน {MAX_LOAN_DAYS} วันนับจากวันนี้</small>
          </label>
          <label>
            วัตถุประสงค์
            <textarea value={purpose} onChange={(event) => setPurpose(event.target.value)} minLength={3} maxLength={500} rows="4" placeholder="ระบุว่าจะนำอุปกรณ์ไปใช้อะไร" required />
          </label>
          <div className="modal-actions">
            <button type="button" className="button button--secondary" onClick={onClose}>ยกเลิก</button>
            <button className="button button--primary" disabled={busy}>{busy ? "กำลังส่ง…" : "ส่งคำขอ"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function AddItemForm({ onSubmit, busy }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [totalQuantity, setTotalQuantity] = useState(1);

  const submit = async (event) => {
    event.preventDefault();
    const success = await onSubmit({ name, description, totalQuantity: Number(totalQuantity) });
    if (success) {
      setName("");
      setDescription("");
      setTotalQuantity(1);
    }
  };

  return (
    <form className="add-item" onSubmit={submit}>
      <div>
        <p className="eyebrow">คลังอุปกรณ์</p>
        <h2>เพิ่มรายการใหม่</h2>
      </div>
      <label>ชื่ออุปกรณ์<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required /></label>
      <label>รายละเอียด<input value={description} onChange={(event) => setDescription(event.target.value)} minLength={2} maxLength={500} required /></label>
      <label>จำนวน<input type="number" min="1" max="10000" value={totalQuantity} onChange={(event) => setTotalQuantity(event.target.value)} required /></label>
      <button className="button button--primary" disabled={busy}>เพิ่มอุปกรณ์</button>
    </form>
  );
}

function UtilizationReport({ report }) {
  const downloadController = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  useEffect(() => () => downloadController.current?.abort(), []);

  const downloadCsv = async () => {
    const controller = new AbortController();
    downloadController.current = controller;
    setDownloading(true);
    setDownloadError(null);

    try {
      const csv = await api.utilizationCsv(controller.signal);
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(csv);
      const link = document.createElement("a");
      link.href = url;
      link.download = "borrowbox-utilization.csv";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (!controller.signal.aborted) setDownloadError(error.message);
    } finally {
      if (!controller.signal.aborted) {
        downloadController.current = null;
        setDownloading(false);
      }
    }
  };

  if (!report) return null;
  return (
    <section className="section-block" aria-labelledby="report-title">
      <div className="section-heading report-heading">
        <div><p className="eyebrow">รายงาน</p><h2 id="report-title">การใช้งานอุปกรณ์</h2></div>
        <div className="report-actions">
          <span className="count-pill">ยืมอยู่ {report.totals.onLoanQuantity} / {report.totals.totalQuantity} ชิ้น</span>
          <button className="button button--secondary button--small" onClick={downloadCsv} disabled={downloading}>
            {downloading ? "กำลังดาวน์โหลด…" : "ดาวน์โหลด CSV"}
          </button>
        </div>
      </div>
      {downloadError && <p className="action-error" role="alert">ดาวน์โหลด CSV ไม่ได้: {downloadError}</p>}
      <div className="table-scroll"><table className="data-table">
        <thead><tr><th>อุปกรณ์</th><th>ทั้งหมด</th><th>ว่าง</th><th>ยืมอยู่</th><th>รออนุมัติ</th><th>รอยืนยันคืน</th><th>เกินกำหนด</th></tr></thead>
        <tbody>
          {report.items.map((row) => (
            <tr key={row.itemId}>
              <td>{row.name}{!row.consistent && <span className="status status--overdue"> ตัวเลขไม่ตรง</span>}</td>
              <td>{row.totalQuantity}</td><td>{row.availableQuantity}</td><td>{row.onLoanQuantity}</td>
              <td>{row.requests.PENDING}</td><td>{row.requests.RETURN_REQUESTED}</td><td>{row.overdueCount}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  );
}

function Dashboard({ user, onLogout, setNotice }) {
  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [overdue, setOverdue] = useState([]);
  const [report, setReport] = useState(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [borrowItem, setBorrowItem] = useState(null);
  const latestQuery = useRef("");
  const loadSequence = useRef(0);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    const custodian = user.role === "CUSTODIAN";
    try {
      const [itemResult, requestResult, overdueResult, reportResult] = await Promise.all([
        api.items(latestQuery.current),
        api.requests(),
        custodian ? api.overdue() : Promise.resolve(null),
        custodian ? api.utilization() : Promise.resolve(null),
      ]);
      if (sequence !== loadSequence.current) return;
      setItems(itemResult.items);
      setReport(reportResult);
      setRequests(requestResult.requests);
      setOverdue(overdueResult ? overdueResult.requests : requestResult.requests.filter((request) => request.overdue));
    } catch (error) {
      if (sequence === loadSequence.current) throw error;
    }
  }, [user.role]);

  const changeQuery = (event) => {
    const value = event.target.value;
    latestQuery.current = value;
    loadSequence.current += 1;
    setQuery(value);
  };

  useEffect(() => {
    // Sprint 3 F-09: debounce search typing; first load runs immediately.
    const timer = setTimeout(() => load().catch((error) => setNotice({ kind: "error", message: error.message })), query ? 300 : 0);
    return () => {
      clearTimeout(timer);
      loadSequence.current += 1;
    };
  }, [load, setNotice, query]);

  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action?.();
      await load();
      setNotice({ kind: "success", message: successMessage });
      return true;
    } catch (error) {
      setNotice({ kind: "error", message: error.message });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const pendingCount = useMemo(() => requests.filter((request) => request.status === "PENDING").length, [requests]);
  const approvedCount = useMemo(() => requests.filter((request) => request.status === "APPROVED").length, [requests]);

  const reject = async (request) => {
    const reason = window.prompt(`เหตุผลที่ปฏิเสธคำขอ ${request.item.name}`);
    if (reason === null) return;
    await run(() => api.reject(request.id, reason), "ปฏิเสธคำขอแล้ว");
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="BorrowBox หน้าหลัก"><span>B</span>BorrowBox</a>
        <div className="user-menu">
          <div className="user-avatar" aria-hidden="true">{user.displayName.slice(0, 1).toUpperCase()}</div>
          <div><strong>{user.displayName}</strong><small>{user.role === "BORROWER" ? "ผู้ยืม" : "ผู้ดูแลคลัง"}</small></div>
          <button className="button button--secondary button--small" onClick={onLogout}>ออกจากระบบ</button>
        </div>
      </header>

      <main id="top" className="dashboard">
        <section className="welcome">
          <div>
            <p className="eyebrow">ภาพรวมวันนี้</p>
            <h1>สวัสดี, {user.displayName}</h1>
            <p>{user.role === "BORROWER" ? "เลือกอุปกรณ์ที่ต้องการ แล้วติดตามสถานะคำขอได้ที่นี่" : "ตรวจสอบคำขอและดูจำนวนอุปกรณ์คงเหลือในคลัง"}</p>
          </div>
          <button className="button button--secondary" disabled={busy} onClick={() => run(null, "อัปเดตข้อมูลแล้ว")}>↻ อัปเดตข้อมูล</button>
        </section>

        <section className="stat-grid" aria-label="สถิติโดยสรุป">
          <article><span>อุปกรณ์พร้อมยืม</span><strong>{items.reduce((sum, item) => sum + item.availableQuantity, 0)}</strong><small>ชิ้นในระบบ</small></article>
          <article><span>คำขอรอตรวจสอบ</span><strong>{pendingCount}</strong><small>รายการ</small></article>
          <article><span>กำลังยืม</span><strong>{approvedCount}</strong><small>รายการ</small></article>
          <article className={overdue.length ? "stat--alert" : undefined}><span>เกินกำหนด</span><strong>{overdue.length}</strong><small>รายการ</small></article>
        </section>

        {user.role === "CUSTODIAN" && overdue.length > 0 && (
          <section className="section-block overdue-panel" aria-labelledby="overdue-title">
            <div className="section-heading">
              <div><p className="eyebrow">ต้องติดตาม</p><h2 id="overdue-title">รายการเกินกำหนด</h2></div>
              <span className="count-pill">{overdue.length} รายการ</span>
            </div>
            <div className="table-scroll"><table className="data-table">
              <thead><tr><th>ผู้ยืม</th><th>อุปกรณ์</th><th>จำนวน</th><th>กำหนดคืน</th></tr></thead>
              <tbody>
                {overdue.map((request) => (
                  <tr key={request.id}><td>{request.borrower.displayName}</td><td>{request.item.name}</td><td>{request.quantity}</td><td>{formatDay(request.dueAt)}</td></tr>
                ))}
              </tbody>
            </table></div>
          </section>
        )}

        {user.role === "CUSTODIAN" && <UtilizationReport report={report} />}

        {user.role === "CUSTODIAN" && <AddItemForm busy={busy} onSubmit={(input) => run(() => api.createItem(input), "เพิ่มอุปกรณ์แล้ว")} />}

        <section className="section-block">
          <div className="section-heading">
            <div><p className="eyebrow">รายการล่าสุด</p><h2>{user.role === "BORROWER" ? "อุปกรณ์ในคลัง" : "สถานะคลัง"}</h2></div>
            <span className="count-pill">{items.length} รายการ</span>
          </div>
          <label className="search-box">
            <span className="sr-only">ค้นหาอุปกรณ์</span>
            <input type="search" value={query} onChange={changeQuery} maxLength={100} placeholder="ค้นหาชื่อหรือรายละเอียดอุปกรณ์…" />
          </label>
          {items.length === 0 && query && <div className="empty-state"><span>⌕</span><h3>ไม่พบอุปกรณ์</h3><p>ลองใช้คำค้นอื่น</p></div>}
          <div className="item-grid">
            {items.map((item) => <ItemCard key={item.id} item={item} onBorrow={user.role === "BORROWER" ? setBorrowItem : null} />)}
          </div>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <div><p className="eyebrow">ประวัติและการอนุมัติ</p><h2>{user.role === "BORROWER" ? "คำขอของฉัน" : "คำขอยืมทั้งหมด"}</h2></div>
            <span className="count-pill">{requests.length} รายการ</span>
          </div>
          <div className="request-list">
            {requests.length === 0 ? <div className="empty-state"><span>□</span><h3>ยังไม่มีคำขอ</h3><p>คำขอใหม่จะแสดงในส่วนนี้</p></div> : requests.map((request) => (
              <RequestRow
                key={request.id}
                request={request}
                role={user.role}
                busy={busy}
                onApprove={(id) => run(() => api.approve(id), "อนุมัติคำขอแล้ว")}
                onReject={reject}
                onReturn={(id) => run(() => api.returnItem(id), "แจ้งคืนแล้ว รอผู้ดูแลยืนยันรับคืน")}
                onConfirmReturn={(id) => run(() => api.confirmReturn(id), "ยืนยันรับคืนแล้ว จำนวนคงเหลืออัปเดตแล้ว")}
              />
            ))}
          </div>
        </section>
      </main>
      <footer>
        <span>BorrowBox · Inventory & Borrowing System</span>
        <span className="release-badge">CPE 334 · Sprint 2 + Sprint 3 progress</span>
      </footer>

      <BorrowDialog
        item={borrowItem}
        busy={busy}
        onClose={() => setBorrowItem(null)}
        onSubmit={async (input) => {
          const success = await run(() => api.createRequest(input), "ส่งคำขอยืมแล้ว");
          if (success) setBorrowItem(null);
        }}
      />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    api.me()
      .then((result) => setUser(result.user))
      .catch((error) => {
        if (error.status !== 401) setNotice({ kind: "error", message: error.message });
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    setBusy(true);
    try {
      const result = await api.login(email, password);
      setUser(result.user);
      setNotice({ kind: "success", message: "เข้าสู่ระบบสำเร็จ" });
    } catch (error) {
      setNotice({ kind: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setBusy(true);
    try {
      await api.logout();
      setUser(null);
      setNotice({ kind: "success", message: "ออกจากระบบแล้ว" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="loading-screen"><div className="brand-mark">B</div><p>กำลังเตรียมระบบ…</p></div>;

  return (
    <>
      <Notice notice={notice} onClose={() => setNotice(null)} />
      {user ? <Dashboard key={user.id} user={user} onLogout={logout} setNotice={setNotice} /> : <Login onLogin={login} busy={busy} />}
    </>
  );
}
