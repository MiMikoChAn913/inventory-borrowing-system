// Assemble the self-contained Deliverable 2 report (report.md + full appendices) into one HTML file.
// Usage: node scripts/build-d2-report.mjs <out.html>   (then print to PDF, e.g. msedge --headless --print-to-pdf)
import { readFileSync, writeFileSync } from "node:fs";
// Minimal Markdown renderer (headings, pipe tables, fenced code, lists, inline code/bold/italic/links)
// so the build needs no extra dependency.
const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (text) => {
  const codes = [];
  let html = escapeHtml(text).replace(/`([^`]+)`/g, (_m, code) => `\u0000${codes.push(code) - 1}\u0000`);
  html = html
    .replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, '<a href="$1">$1</a>')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");
  return html.replace(/\u0000(\d+)\u0000/g, (_m, i) => `<code>${codes[Number(i)]}</code>`);
};
const cells = (row) => row.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((cell) => cell.trim());
const marked = {
  parse(markdown) {
    const lines = markdown.split("\n");
    const out = [];
    for (let i = 0; i < lines.length; ) {
      const line = lines[i];
      if (line.startsWith("```")) {
        const body = [];
        for (i += 1; i < lines.length && !lines[i].startsWith("```"); i += 1) body.push(lines[i]);
        out.push(`<pre><code>${escapeHtml(body.join("\n"))}</code></pre>`);
        i += 1;
      } else if (/^#{1,6} /.test(line)) {
        const level = line.match(/^#+/)[0].length;
        out.push(`<h${level}>${inline(line.slice(level + 1))}</h${level}>`);
        i += 1;
      } else if (line.startsWith("|") && /^\|[\s:|-]+\|?\s*$/.test(lines[i + 1] ?? "")) {
        const head = cells(line);
        const rows = [];
        for (i += 2; i < lines.length && lines[i].startsWith("|"); i += 1) rows.push(cells(lines[i]));
        out.push(`<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      } else if (/^\s*([-*]|\d+\.) /.test(line)) {
        const ordered = /^\s*\d+\. /.test(line);
        const items = [];
        for (; i < lines.length && /^\s*([-*]|\d+\.) /.test(lines[i]); i += 1) items.push(lines[i].replace(/^\s*([-*]|\d+\.) /, ""));
        const tag = ordered ? "ol" : "ul";
        out.push(`<${tag}>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</${tag}>`);
      } else if (/^!\[[^\]]*\]\([^)]+\)\s*$/.test(line)) {
        // Images are embedded as data URIs (paths relative to the report folder) so the output is self-contained.
        const [, alt, src] = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
        const bytes = readFileSync(new URL(src, new URL("../docs/deliverables/deliverable-2/", import.meta.url)));
        const type = /\.png$/i.test(src) ? "image/png" : "image/jpeg";
        out.push(`<figure><img alt="${escapeHtml(alt)}" src="data:${type};base64,${bytes.toString("base64")}"><figcaption>${inline(alt)}</figcaption></figure>`);
        i += 1;
      } else if (line.startsWith("<div")) {
        out.push(line);
        i += 1;
      } else if (!line.trim()) {
        i += 1;
      } else {
        const para = [];
        for (; i < lines.length && lines[i].trim() && !/^(#|\||```|\s*([-*]|\d+\.) |<div)/.test(lines[i]); i += 1) para.push(lines[i]);
        out.push(`<p>${inline(para.join(" "))}</p>`);
      }
    }
    return out.join("\n");
  },
};

const out = process.argv[2] ?? "deliverable-2.html";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
// Demote headings by one level so appendix documents nest under their appendix title.
const demote = (md) => md.replace(/^(#{1,5}) /gm, "#$1 ");
const summarize = (path) =>
  read(path)
    .split("\n")
    .filter((line) => /^(#|\$|✔|✖|ℹ (tests|pass|fail|skipped))|AssertionError|^\s+\d+ !== |Missing expected/.test(line))
    .join("\n");

const appendices = [
  ["S2", "Sprint 2 contract v1.0 (F-07, F-08)", read("docs/sprints/sprint-2/contract.md")],
  ["S2-STS", "Sprint 2 Software Test Specification v1.0 / v1.1", read("docs/sprints/sprint-2/sts.md")],
  ["S3", "Sprint 3 contract v1.0 (F-09, F-10)", read("docs/sprints/sprint-3/contract.md")],
  ["S3-STS", "Sprint 3 Software Test Specification v1.0", read("docs/sprints/sprint-3/sts.md")],
  ["SRS", "Software Requirements Specification v2.1", read("docs/srs.md")],
  ["FI", "Feature inventory and status", read("docs/features.md")],
  ["SDS", "System-Level Software Design Specification v2.1", read("docs/system-sds.md")],
  ["TM", "Complete requirements traceability matrix", read("docs/traceability.md")],
  ["P", "Three-sprint plan", read("docs/sprints/plan.md")],
  ["S1", "Sprint 1 contract v1.1 (baseline, with Lab 7 revision)", read("docs/sprints/sprint-1/inventory-borrowing.md")],
  ["S1-STS", "Sprint 1 STS v1.1", read("docs/sprints/sprint-1/sts.md")],
  ["L", "Execution logs (summaries; full logs in the repository)", [
    "### S2-RED-unit.log (commit 6e6fea1)", "```", summarize("docs/sprints/sprint-2/evidence/S2-RED-unit.log"), "```",
    "### S2-RED-integration.log (commit 6e6fea1)", "```", summarize("docs/sprints/sprint-2/evidence/S2-RED-integration.log"), "```",
    "### S2-GREEN-unit.log / S2-GREEN-integration.log (commit f570c44)", "```",
    summarize("docs/sprints/sprint-2/evidence/S2-GREEN-unit.log"), summarize("docs/sprints/sprint-2/evidence/S2-GREEN-integration.log"), "```",
    "### S3-RED (commit 2f2c5f2)", "```", summarize("docs/sprints/sprint-3/evidence/S3-RED-unit.log"), summarize("docs/sprints/sprint-3/evidence/S3-RED-integration.log"), "```",
    "### S3-GREEN full suite (commit 26a3404)", "```", summarize("docs/sprints/sprint-3/evidence/S3-GREEN-unit.log"), summarize("docs/sprints/sprint-3/evidence/S3-GREEN-integration.log"), "```",
    "### E-DEMO-local.log (API demonstration, full)", "```", read("docs/deliverables/deliverable-2/evidence/E-DEMO-local.log"), "```",
  ].join("\n")],
];

let markdown = read("docs/deliverables/deliverable-2/report.md");
markdown += "\n\n| Appendix | Content |\n|---|---|\n" + appendices.map(([id, title]) => `| ${id} | ${title} |`).join("\n");
for (const [id, title, body] of appendices) {
  markdown += `\n\n<div class="page-break"></div>\n\n# Appendix ${id} - ${title}\n\n${demote(body)}`;
}

const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>CPE334 Deliverable 2 - Team 2</title>
<style>
@page { size: A4; margin: 14mm 12mm 16mm; }
body { font-family: "Segoe UI", "Leelawadee UI", Tahoma, sans-serif; font-size: 10pt; line-height: 1.4; color: #1b1f1e; }
h1 { font-size: 17pt; border-bottom: 2px solid #e8742f; padding-bottom: 4px; margin-top: 22px; break-before: page; }
h1:first-of-type { break-before: avoid; }
h2 { font-size: 13pt; margin-top: 16px; color: #8a3b0c; } h3 { font-size: 11pt; } h4, h5, h6 { font-size: 10pt; }
table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 8.5pt; page-break-inside: auto; }
tr { break-inside: avoid; } th { background: #e8742f; color: white; text-align: left; }
th, td { border: 1px solid #f0c2a4; padding: 3px 5px; vertical-align: top; overflow-wrap: anywhere; }
tr:nth-child(even) td { background: #fdf1ea; }
code { font-family: Consolas, monospace; font-size: 8.5pt; background: #f4f4f4; padding: 0 2px; }
pre { background: #f6f6f6; border: 1px solid #ddd; padding: 6px; font-size: 7.6pt; white-space: pre-wrap; overflow-wrap: anywhere; }
pre code { background: none; padding: 0; }
.page-break { break-after: page; }
figure { margin: 8px 0; break-inside: avoid; } figure img { max-width: 100%; border: 1px solid #ccc; } figcaption { font-size: 8pt; color: #555; }
</style></head><body>${marked.parse(markdown)}</body></html>`;
writeFileSync(out, html);
console.log(`wrote ${out}`);
