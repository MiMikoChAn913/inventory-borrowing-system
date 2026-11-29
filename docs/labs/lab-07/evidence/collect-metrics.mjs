// Lab 7 Part C metric collector (read-only GitHub queries through the gh CLI).
// Usage (repo root): node docs/labs/lab-07/evidence/collect-metrics.mjs <release-sha> <deploy-run-id> > docs/labs/lab-07/evidence/C-metrics.md
import { execFileSync } from "node:child_process";

const REPO = "MiMikoChAn913/inventory-borrowing-system";
const [releaseSha, deployRunId] = process.argv.slice(2);
const WINDOW_START = new Date("2026-11-01T00:00:00+07:00");
const snapshot = new Date();
const ict = (d) => new Date(d).toLocaleString("sv-SE", { timeZone: "Asia/Bangkok" }).slice(0, 16) + " ICT";
const inWindow = (d) => d && new Date(d) >= WINDOW_START && new Date(d) <= snapshot;
const api = (path) => JSON.parse(execFileSync("gh", ["api", "--paginate", "--slurp", path], { encoding: "utf8", maxBuffer: 64 << 20 })).flat();

const issues = api(`repos/${REPO}/issues?state=all&per_page=100`).filter((i) => !i.pull_request);
const pulls = api(`repos/${REPO}/pulls?state=closed&per_page=100`);
const runs = api(`repos/${REPO}/actions/workflows/ci-docker.yml/runs?per_page=100`).flatMap((p) => p.workflow_runs ?? p);

const completed = issues.filter((i) => i.state === "closed" && inWindow(i.closed_at)).sort((a, b) => b.number - a.number);
const merged = pulls.filter((p) => inWindow(p.merged_at)).sort((a, b) => b.number - a.number);
const uat = issues.filter((i) => i.labels.some((l) => l.name === "uat") && i.labels.some((l) => l.name === "bug") && inWindow(i.created_at));
const ci = runs.filter((r) => inWindow(r.created_at)).sort((a, b) => b.id - a.id);
const ciCount = ci.reduce((acc, r) => ((acc[r.conclusion ?? r.status] = (acc[r.conclusion ?? r.status] ?? 0) + 1), acc), {});

const log = execFileSync("gh", ["run", "view", deployRunId, "--repo", REPO, "--log"], { encoding: "utf8", maxBuffer: 64 << 20 });
const counts = [...log.matchAll(/ℹ (tests|pass|fail|skipped) (\d+)/g)].map((m) => [m[1], Number(m[2])]);
const suites = [counts.slice(0, 4), counts.slice(4, 8)].map((s) => Object.fromEntries(s));

const out = [];
out.push(`# Lab 7 Part C metrics`, ``, `Repository: https://github.com/${REPO}`);
out.push(`Observation window: ${ict(WINDOW_START)} to snapshot ${ict(snapshot)} (inclusive). Release under test: \`${releaseSha}\`, Deploy demo run ${deployRunId}.`, ``);
out.push(`| Metric | Value |`, `|---|---|`);
out.push(`| M-01 Issues closed in window | ${completed.length} (${completed.filter((i) => i.state_reason === "completed").length} completed, ${completed.filter((i) => i.state_reason !== "completed").length} other) |`);
out.push(`| M-02 PRs merged in window | ${merged.length} (main ${merged.filter((p) => p.base.ref === "main").length}, staging ${merged.filter((p) => p.base.ref === "staging").length}) |`);
out.push(`| M-03 Tests on release run | unit ${suites[0].pass}/${suites[0].tests} pass, ${suites[0].fail} fail, ${suites[0].skipped} skip; integration ${suites[1].pass}/${suites[1].tests} pass, ${suites[1].fail} fail, ${suites[1].skipped} skip |`);
out.push(`| M-04 UAT defects opened in window (labels uat+bug) | ${uat.length} opened, ${uat.filter((i) => i.state === "closed").length} closed, ${uat.filter((i) => i.state === "open").length} open |`);
out.push(`| M-05 ci-docker.yml runs in window | ${ci.length}: ${Object.entries(ciCount).map(([k, v]) => `${k} ${v}`).join(", ")} |`, ``);
out.push(`## M-01 Issues closed`, ``, `| Issue | Title | Closed | Reason |`, `|---|---|---|---|`);
completed.forEach((i) => out.push(`| #${i.number} | ${i.title.replace(/\|/g, "/")} | ${ict(i.closed_at)} | ${i.state_reason} |`));
out.push(``, `## M-02 PRs merged`, ``, `| PR | Title | Merged | Target |`, `|---|---|---|---|`);
merged.forEach((p) => out.push(`| #${p.number} | ${p.title.replace(/\|/g, "/")} | ${ict(p.merged_at)} | ${p.base.ref} |`));
out.push(``, `## M-04 UAT defects`, ``, `| Issue | Title | Opened | State | Closed |`, `|---|---|---|---|---|`);
uat.forEach((i) => out.push(`| #${i.number} | ${i.title.replace(/\|/g, "/")} | ${ict(i.created_at)} | ${i.state} | ${i.closed_at ? ict(i.closed_at) : "-"} |`));
out.push(``, `## M-05 CI runs (ci-docker.yml, all branches and events)`, ``, `| Run ID | Created | Branch | Event | Outcome |`, `|---|---|---|---|---|`);
ci.forEach((r) => out.push(`| ${r.id} | ${ict(r.created_at)} | ${r.head_branch} | ${r.event} | ${r.conclusion ?? r.status} |`));
console.log(out.join("\n"));
