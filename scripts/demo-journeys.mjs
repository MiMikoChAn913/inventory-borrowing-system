// Deliverable 2 program demonstrations as an API transcript (Sprint 1 continuity, F-07, F-08, F-09).
// Usage: BASE_URL=http://localhost:3000 DEMO_BORROWER_EMAIL=... DEMO_BORROWER_PASSWORD=...
//        DEMO_CUSTODIAN_EMAIL=... DEMO_CUSTODIAN_PASSWORD=... node scripts/demo-journeys.mjs
// Uses synthetic data only. Passwords are read from the environment and never printed.
const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const env = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required.`);
  return value;
};

const session = (label) => {
  let cookie = "";
  const call = async (method, path, body) => {
    const response = await fetch(base + path, {
      method,
      headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const json = response.status === 204 ? null : await response.json().catch(() => null);
    return { status: response.status, body: json };
  };
  return { label, call };
};

let failures = 0;
const step = (id, actor, action, expected, actual, detail = "") => {
  const ok = expected === actual;
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} | ${id} | ${actor} | ${action} | expected ${expected} | actual ${actual}${detail ? ` | ${detail}` : ""}`);
};
const DAY = 24 * 60 * 60 * 1000;
const bangkokDate = (offset) => new Date(Date.now() + 7 * 60 * 60 * 1000 + offset * DAY).toISOString().slice(0, 10);

const borrower = session("Borrower");
const custodian = session("Custodian");
const anonymous = session("Anonymous");
const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);

console.log(`# Deliverable 2 API demonstration`);
console.log(`# target ${base} | started ${new Date().toISOString()} | Bangkok today ${bangkokDate(0)}`);
const version = await anonymous.call("GET", "/api/version");
console.log(`# /api/version -> ${version.status} ${JSON.stringify(version.body)}`);
const health = await anonymous.call("GET", "/api/ready");
console.log(`# /api/ready -> ${health.status} ${JSON.stringify(health.body)}`);

let r = await borrower.call("POST", "/api/auth/login", { email: env("DEMO_BORROWER_EMAIL"), password: env("DEMO_BORROWER_PASSWORD") });
step("S1-AUTH", "Borrower", "login", 200, r.status, `role ${r.body?.user?.role}`);
r = await custodian.call("POST", "/api/auth/login", { email: env("DEMO_CUSTODIAN_EMAIL"), password: env("DEMO_CUSTODIAN_PASSWORD") });
step("S1-AUTH", "Custodian", "login", 200, r.status, `role ${r.body?.user?.role}`);

console.log("\n## J1 Sprint 1 continuity + F-08: request -> approve -> return report -> confirm (persistence)");
r = await custodian.call("POST", "/api/items", { name: `Demo kit ${stamp}`, description: "Synthetic Deliverable 2 item", totalQuantity: 5 });
step("AC-INV-02", "Custodian", "add item qty 5", 201, r.status);
const item = r.body.item;
r = await borrower.call("POST", "/api/borrow-requests", { itemId: item.id, quantity: 2, purpose: "Deliverable 2 demo", dueDate: bangkokDate(7) });
step("AC-BR-01/AC-DUE-01", "Borrower", `create qty 2 due ${bangkokDate(7)}`, 201, r.status, `status ${r.body?.request?.status}, dueAt ${r.body?.request?.dueAt}`);
const requestId = r.body.request.id;
r = await custodian.call("POST", `/api/borrow-requests/${requestId}/approve`);
step("AC-BR-04", "Custodian", "approve", 200, r.status, `status ${r.body?.request?.status}`);
const stock = async () => (await borrower.call("GET", "/api/items")).body.items.find((i) => i.id === item.id).availableQuantity;
step("AC-BR-04", "Borrower", "stock after approval", 3, await stock());
r = await borrower.call("POST", `/api/borrow-requests/${requestId}/return`);
step("AC-RET-01", "Borrower", "report return", "RETURN_REQUESTED", r.body?.request?.status, `HTTP ${r.status}`);
step("AC-RET-01", "Borrower", "stock after report (unchanged)", 3, await stock());
r = await borrower.call("POST", `/api/borrow-requests/${requestId}/confirm-return`);
step("AC-RET-04", "Borrower", "confirm-return (forbidden role)", 403, r.status, `code ${r.body?.error?.code}`);
r = await custodian.call("POST", `/api/borrow-requests/${requestId}/confirm-return`);
step("AC-RET-02", "Custodian", "confirm-return", 200, r.status, `status ${r.body?.request?.status}, confirmedBy ${r.body?.request?.returnConfirmedBy?.displayName}`);
step("AC-RET-02", "Borrower", "stock after confirmation", 5, await stock());
r = await custodian.call("POST", `/api/borrow-requests/${requestId}/confirm-return`);
step("AC-RET-03", "Custodian", "second confirm (no double restore)", 409, r.status);
const fresh = session("Borrower (new session)");
await fresh.call("POST", "/api/auth/login", { email: env("DEMO_BORROWER_EMAIL"), password: env("DEMO_BORROWER_PASSWORD") });
r = await fresh.call("GET", "/api/borrow-requests");
const saved = r.body.requests.find((q) => q.id === requestId);
step("AC-PERSIST-01", "Borrower (new session)", "retrieve saved request", "RETURNED", saved?.status,
  `dueAt ${saved?.dueAt}, returnRequestedAt ${saved?.returnRequestedAt}, returnedAt ${saved?.returnedAt}, returnedLate ${saved?.returnedLate}`);

console.log("\n## J2 F-07 due-date rules and overdue access");
for (const [offset, expected] of [[14, 201], [15, 400], [-1, 400]]) {
  r = await borrower.call("POST", "/api/borrow-requests", { itemId: item.id, quantity: 1, purpose: "Due date boundary", dueDate: bangkokDate(offset) });
  step(expected === 201 ? "AC-DUE-01" : "AC-DUE-02", "Borrower", `create due today${offset >= 0 ? "+" : ""}${offset} (${bangkokDate(offset)})`, expected, r.status, r.body?.error?.message ?? `status ${r.body?.request?.status}`);
}
r = await borrower.call("GET", "/api/borrow-requests/overdue");
step("AC-DUE-04", "Borrower", "GET /overdue (forbidden role)", 403, r.status, `body has requests: ${Boolean(r.body?.requests)}`);
r = await custodian.call("GET", "/api/borrow-requests/overdue");
step("AC-DUE-04", "Custodian", "GET /overdue", 200, r.status, `${r.body?.requests?.length} overdue loan(s)`);
r = await anonymous.call("GET", "/api/borrow-requests/overdue");
step("AC-AUTH-01", "Anonymous", "GET /overdue", 401, r.status);

console.log("\n## J3 F-09 search and utilization report (Sprint 3 progress)");
r = await borrower.call("GET", `/api/items?q=${encodeURIComponent(`DEMO KIT ${stamp}`)}`);
step("AC-SRCH-01", "Borrower", "search upper-case name", 1, r.body?.items?.length, `HTTP ${r.status}`);
r = await borrower.call("GET", `/api/items?q=${"x".repeat(101)}`);
step("AC-SRCH-03", "Borrower", "search 101 chars", 400, r.status);
r = await borrower.call("GET", "/api/reports/utilization");
step("AC-RPT-03", "Borrower", "GET report (forbidden role)", 403, r.status);
r = await custodian.call("GET", "/api/reports/utilization");
const row = r.body?.items?.find((i) => i.itemId === item.id);
step("AC-RPT-01", "Custodian", "report row for demo kit", true, row?.consistent,
  `total ${row?.totalQuantity}, available ${row?.availableQuantity}, onLoan ${row?.onLoanQuantity}, pending ${row?.requests?.PENDING}, returned ${row?.requests?.RETURNED}`);

console.log(`\n# finished ${new Date().toISOString()} | failures ${failures}`);
process.exitCode = failures ? 1 : 0;
