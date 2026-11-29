"""Build a clearly incomplete Lab 7 preparation pack from dated evidence."""
from pathlib import Path
import json
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, PageBreak, Spacer

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "docs/labs/lab-07/evidence/metrics"
OUT = ROOT / "output/pdf/lab7_sec1_พวกพี่ชอบบิด_PREPARATION.pdf"
REPO = "https://github.com/MiMikoChAn913/inventory-borrowing-system"
S = json.loads((DATA / "snapshot.json").read_text(encoding="utf-8"))
ISSUES = json.loads((DATA / "issue-source.json").read_text(encoding="utf-8"))
PRS = json.loads((DATA / "pr-source.json").read_text(encoding="utf-8"))
CI = json.loads((DATA / "ci-source.json").read_text(encoding="utf-8"))["runs"]
B = S["baseline"]
M = S["metrics"]
if B["commit"] != "7a737a44a38eb9334fa11f28202bbb878967a95e":
    raise ValueError("Update/review the proposal and version table before changing this pack's baseline")
pdfmetrics.registerFont(TTFont("Tahoma", r"C:\Windows\Fonts\tahoma.ttf"))
pdfmetrics.registerFont(TTFont("Tahoma-Bold", r"C:\Windows\Fonts\tahomabd.ttf"))
pdfmetrics.registerFontFamily("Tahoma", normal="Tahoma", bold="Tahoma-Bold")
INK = colors.HexColor("#17324d")
GREEN = colors.HexColor("#0a654d")
MUTED = colors.HexColor("#556575")
GRID = colors.HexColor("#ccd8df")
BODY = ParagraphStyle("body", fontName="Tahoma", fontSize=9, leading=13, textColor=INK, spaceAfter=7)
H1 = ParagraphStyle("h1", parent=BODY, fontName="Tahoma-Bold", fontSize=15, leading=20, spaceAfter=10)
H2 = ParagraphStyle("h2", parent=BODY, fontName="Tahoma-Bold", fontSize=10.5, leading=15, textColor=GREEN, spaceBefore=7)
SMALL = ParagraphStyle("small", parent=BODY, fontSize=7.6, leading=10.5, textColor=MUTED)
CELL = ParagraphStyle("cell", parent=BODY, fontSize=7.8, leading=10.5, spaceAfter=0)
HEAD = ParagraphStyle("head", parent=CELL, fontName="Tahoma-Bold", textColor=colors.white)


def p(text, style=BODY):
    return Paragraph(text, style)


def link(label, href):
    href = href if href.startswith("http") else REPO + href
    return f'<link href="{href}" color="#0a654d"><u>{escape(label)}</u></link>'


def table(headers, rows, widths, small=False):
    cell = ParagraphStyle("tiny", parent=CELL, fontSize=7.1, leading=9.4) if small else CELL
    data = [[p(str(c), HEAD) for c in headers]] + [[p(str(c), cell) for c in row] for row in rows]
    result = Table(data, colWidths=[w*mm for w in widths], hAlign="LEFT", repeatRows=1)
    result.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), INK),
        ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, colors.HexColor("#f3f7fa")]),
        ("GRID", (0,0), (-1,-1), .4, GRID), ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("LEFTPADDING", (0,0), (-1,-1), 5), ("RIGHTPADDING", (0,0), (-1,-1), 5),
        ("TOPPADDING", (0,0), (-1,-1), 4 if small else 5),
        ("BOTTOMPADDING", (0,0), (-1,-1), 4 if small else 5),
    ]))
    return result


def warning(text):
    t=Table([[p(text, CELL)]], colWidths=[178*mm])
    t.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,-1),colors.HexColor("#fff2e6")),
        ("BOX",(0,0),(-1,-1),.7,colors.HexColor("#bd752d")),
        ("LEFTPADDING",(0,0),(-1,-1),9),("RIGHTPADDING",(0,0),(-1,-1),9),
        ("TOPPADDING",(0,0),(-1,-1),8),("BOTTOMPADDING",(0,0),(-1,-1),8),
    ]))
    return t


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Tahoma",7)
    canvas.setFillColor(MUTED)
    canvas.setStrokeColor(GRID)
    canvas.line(16*mm,12*mm,194*mm,12*mm)
    canvas.drawString(16*mm,8*mm,"TH-039 พวกพี่ชอบบิด | Sec 1 | PREPARATION - NOT APPROVED")
    canvas.drawRightString(194*mm,8*mm,f"29 Nov 2026 | {doc.page}")
    canvas.restoreState()


story=[
    p("CPE 334 - Lab 7",H1),
    p("Software maintenance, metrics and release readiness",H2),
    warning("<b>PREPARATION DRAFT - NOT A COMPLETED SUBMISSION.</b> No topic has instructor/TA approval. The new rule, RED/GREEN and maintenance release have not been implemented. This pack contains a reviewable proposal and actual baseline metrics only."),
    Spacer(1,8),
    table(["Team / members","Value"],[
        ["TH-039 / section 1","พวกพี่ชอบบิด - Theme 2: Inventory and Borrowing System (BorrowBox)"],
        ["Natsumi Takagi","67070505202 / MiMikoChAn913"],
        ["Ploychanok Imsuwan","67070505205 / ploychanokimsu-lgtm"],
        ["Repository",link("inventory-borrowing-system",REPO)],
    ],[48,130]),
    p("Contents",H2),
    table(["Part","Pages","Evidence / state"],[
        ["A - Change impact and proposed contract","1-2","A-01..03: proposal only; approval/review pending"],
        ["B - Implementation and delivery","3","B-00: baseline verified; new-rule work not started"],
        ["C - Five objective baseline metrics","4-5","C-01..05: dated real source lists and CI output"],
        ["D - Readiness and retrospective","6-7","D-01..03: NOT READY; team-reviewable drafts"],
    ],[68,16,94]),
    p("Part A - A-01: precise change request",H2),
    p(link("Issue #23 - proposal awaiting TA approval","/issues/23")+" changes an existing Sprint 1 F-03 / FR-03 quantity rule, rather than repairing the Lab 6 ownership defect or adding a later-sprint subsystem."),
    table(["Old behavior (correct today)","Proposed changed behavior"],[
        ["Positive request quantity within stock, API ceiling 1000. Quantity 4 with stock 10 is valid.","New requests must have 1..3 units and fit stock. Quantity 4 with stock 10 returns 400 with no record/stock change."],
        ["Stock is allocated on approval; old requests retain their quantity.","Preserve allocation, ownership/state rules and historical requests above 3. This is per request, not an aggregate borrower quota."],
    ],[89,89]),
    p("Reason: introduce an explicit small per-request allocation policy for shared teaching equipment. The student must obtain TA approval of this exact rule. Approver, date, evidence and teammate contract review: <b>PENDING</b>.",SMALL),
    PageBreak(),
    p("Part A - A-02/A-03: baseline, impact and contract",H1),
    p("Accepted Sprint 1 and actual pre-change main: <b>7a737a44a38eb9334fa11f28202bbb878967a95e</b>, revision <b>inventory-borrowing-00007-kxx</b>. Partner retest/Accepted was recorded for 29 Nov 15:32-15:33 ICT in "+link("Issue #20","/issues/20#issuecomment-7254132743")+" and the "+link("D-02 partner record","/blob/665e4435783c3cec0bc5f992566ef59877d4afa1/docs/labs/lab-06/evidence/D-02-partner-retest-acceptance.md")+". Preparation staging de4ff936 has the same tree; main differs by the release merge."),
    table(["Impact / requirement","Proposed contract revision","Module / test protection"],[
        ["FR-03 / F-03 / BR-08 new","SRS: newly created requests 1..3; HTTP 400 above cap. Keep available-stock validation.","API request schema + creation-only service rule; L7-I01..03"],
        ["UI / API callers","Feature SDS: Thai cap guidance; numeric max min(3, available). Server enforces direct requests too.","BorrowDialog in App.jsx; L7-UI01 and direct API checks"],
        ["FR-05/06; BR-02/05/06","System SDS/AC: grandfather historical qty 4+, preserve approval/return transactions and 403/409 order.","Do not cap shared availability helper; L7-I04..06 and existing regressions"],
        ["FR-07; data/history","Inventory quantity is not capped at 3. No schema/migration: stored old quantities remain valid.","Inventory schema unchanged; L7-I07; PostgreSQL history assertions"],
        ["NFR-03/06 / delivery","STS v1.1 proposed before code; retain old tests and add boundaries, historical and access cases.","Same required CI and reviewed staging/main release; live changed/preserved checks"],
    ],[37,79,62]),
    p("Proposed executable-case contract (not run)",H2),
    table(["AC / STS suffix","Inputs / preconditions","Specific proposed result"],[
        ["L7-01 / I01","Borrower; stock 10; qty 3","201 PENDING; stock remains 10"],
        ["L7-02 / I02","Borrower; stock 10; qty 4","400; no record or stock write; old result 201 gives meaningful RED"],
        ["L7-03 / U01","0, -1, 1.5, string 2, null","400 through API; no record/stock change"],
        ["L7-04 / I03","Stock 2; qty 3","409; stock remains 2; no request"],
        ["L7-05 / I04","Historical qty 4 PENDING; stock 10","Approve 10->6, owner return 6->10; cap not retroactive"],
        ["L7-06 / I05","New qty 3 approve/return","10->7->10; duplicate 409; non-owner 403"],
        ["L7-07 / I06","No session / Custodian; qty 4","401 / 403 before input validation; no writes"],
        ["L7-08 / I07","Custodian adds stock 10","201; inventory stays 10/10"],
        ["L7-09 / UI01","Available 2 then 10","Input max 2 then 3; Thai cap message; direct qty 4 rejected"],
    ],[32,58,88]),
    p("Contract supplement v1.1 is DRAFT / NOT ACTIVE. Finalize the relevant canonical SRS, Feature/System SDS, AC and STS revisions and obtain substantive teammate review before implementation. No historical contract version is overwritten.",SMALL),
    PageBreak(),
    p("Part B - B-00: implementation not started",H1),
    warning("<b>New-rule RED: NOT RUN. Implementation: NOT STARTED. GREEN: NOT RUN. Maintenance main release/deployment/user checks: NOT PERFORMED.</b> Existing green baseline results below do not satisfy the Lab 7 RED/GREEN requirement."),
    p("Required sequence after approval",H2),
    p("1. Record TA approval (exact old/new scope, name, date, evidence).<br/>2. Commit and obtain teammate review of the final v1.1 engineering contract before code.<br/>3. Add a quantity-4/stock-10 boundary test on the actual pre-change implementation; preserve its expected-400/actual-201 failure and RED commit.<br/>4. Implement the bounded creation cap and UI guidance in a later commit. Run the same test GREEN and retain historical-quantity, domain and access regressions.<br/>5. Review/CI into staging, reviewed main release, deploy through the Lab 5 pipeline and record the real SHA/digest/revision.<br/>6. Check the new boundary and preserved normal/ownership/history paths on the public URL; refresh metrics and finish this PDF."),
    p("Verified existing baseline - not new-rule GREEN",H2),
    p("Run "+link(str(B["run_id"]),B["run_url"])+" tested main commit "+B["commit"]+". Actual workflow command: <b>pnpm test</b>. Unit rules, ownership-before-state and the PostgreSQL request/approve/return journey are relevant preserved behaviors."),
    table(["Suite","Tests","Passed","Failed","Skipped","Cancelled"],[
        ["Unit",10,10,0,0,0],["PostgreSQL integration",6,6,0,0,0],["Combined",16,16,0,0,0],
    ],[58,24,24,24,24,24]),
    p("Selected actual CI summary (log prefixes removed; full selected output retained in baseline-test-summary.log)",SMALL),
]
summary=[]
for line in (DATA/"baseline-test-summary.log").read_text(encoding="utf-8").splitlines():
    if any(f" {name} " in line for name in ("tests","pass","fail","skipped","cancelled")):
        payload=line.split("Z ",1)[-1].replace("ℹ ","")
        summary.append(payload)
story += [p("<br/>".join(map(escape,summary)),SMALL),
    p("Baseline deployment",H2),p(escape(B["revision"])+" serves "+link("the public BorrowBox URL",B["url"])+". Deployment and login/inventory, health/readiness/database and HTML smoke checks passed on 27 Nov. This describes the accepted baseline only; no new Lab 7 revision exists.",SMALL),
    p("Image: "+escape(B["image"]),SMALL),PageBreak(),
    p("Part C - five dated baseline metrics",H1),
    p("Snapshot: "+escape(S["snapshot_ict"])+". Window starts "+escape(S["window_start"])+", inclusive. Scope: this repository only. This is a pre-change snapshot and must be refreshed against the eventual maintenance release.",SMALL),
    table(["Metric / evidence","Value","Definition / source scope"],[
        ["M-01 / C-01",M["completed_issues"],"Non-PR Issues closed as completed in window; duplicates/cancellations excluded"],
        ["M-02 / C-02",M["merged_prs"],"PRs merged in window; targets and dates below"],
        ["M-03 / C-03",f"{B['totals']['pass']} pass / {B['totals']['fail']} fail / {B['totals']['skipped']} skip","Unit + integration, one baseline commit 7a737a4/run 46029433147; output on p.3"],
        ["M-04 / C-04",f"{M['uat_defects']['open']} open / {M['uat_defects']['closed']} closed","Issues opened in window with both uat and bug labels; tracker closure is distinct from independent acceptance"],
        ["M-05 / C-05"," / ".join(f"{count} {name}" for name,count in sorted(M['ci_run_outcomes'].items())),"ci-docker.yml only; all branches/events; distinct run IDs in window, latest attempt observed; full list p.5"],
    ],[34,39,105]),
    p(f"C-01 source list - {M['completed_issues']} completed Issues",H2),
    table(["Issue","Closed (UTC)","Completed work"],[[str(i["number"]),i["closed_at"],escape(i["title"])] for i in ISSUES["completed_in_window"]],[16,43,119]),
    p(f"C-02 source list - {M['merged_prs']} merged PRs",H2),
    table(["PR","Merged (UTC)","Target","Work"],[[pr["number"],pr["merged_at"],pr["target"],escape(pr["title"])] for pr in PRS["merged_in_window"]],[12,40,20,106],small=True),
    p("C-04: Issue #20 is the only uat+bug entry: Minor, closed as completed 27 Nov 15:57:27 UTC. Its recorded partner retest/Accepted is dated 29 Nov 15:32-15:33 ICT (p.2). No percentage is inferred from these counts.",SMALL),
    PageBreak(),p("Part C - C-05 CI source list and interpretation",H1),
    p(f"{len(CI)} distinct runs of ci-docker.yml. A failed/cancelled run is retained in the denominator; reruns count once by run ID, with the latest attempt shown. Source collection paginates every API list.",SMALL),
    table(["Run ID","Created (UTC)","Branch","Outcome"],[[r["id"],r["created_at"],escape(r["head_branch"] or ""),r["conclusion"] or r["status"]] for r in CI],[35,42,77,24],small=True),
    p("The sole failed run 43618860017 belongs to evidence/ci-gate-failure (the intentional Lab 5 merge-gate demonstration). Runs 45590214854 and 46250066598 were cancelled on the Lab 6 documentation branch; no unverified reason for cancellation is asserted.",SMALL),
    p("Evidence-based action (under 100 words)",H2),
    p("The baseline suites are green and the UAT tracker has no open defect, but Issue #20 shows that a small validation-order change can affect access behavior. Preserve the existing unit and PostgreSQL suite while adding creation-limit boundaries; do not put the new cap in the shared availability check used by historical approvals. Owner: Natsumi, with Ploychanok reviewing the contract before implementation and regression evidence before release. Refresh metrics against the maintenance-release SHA before submission."),
    PageBreak(),p("Part D - D-01 release readiness",H1),
    warning("<b>NOT READY for the proposed maintained Sprint 1 scope.</b> The accepted baseline is deployed; the proposed three-unit policy has not been approved, implemented or deployed. This is not a claim that the entire project is complete."),
    Spacer(1,8),
    table(["Readiness item","Observed state","Owner / next action"],[
        ["TA change approval","PENDING; student confirmed none","Natsumi sends Issue #23 request; retain name/date/evidence"],
        ["Impact + contract review","Proposal v0.1 / supplement v1.1 DRAFT","Ploychanok reviews final contract before code"],
        ["Changed-behavior RED/GREEN","NOT RUN; no implementation","Natsumi preserves actual test-first commits after gates"],
        ["Existing regression","Baseline 10 unit + 6 integration passed","Retain; rerun with new tests on actual maintained release"],
        ["Changed/preserved public checks","NOT RUN on a changed release","Both members record domain, access and history outcomes after deploy"],
        ["Defects by severity/status","Baseline #20 Minor closed; partner retest recorded","No Critical/Major in scoped tracker; do not infer new-release correctness"],
        ["Deployment/smoke","Baseline run 46029433147 passed; no new release","Record maintenance SHA/digest/revision and actual smoke results"],
        ["Config/secrets","No config/IAM/billing/secret change proposed","Retain WIF/Secret Manager; check staged diff"],
        ["Docs/run instructions","Preparation only; active contract still v1.0","Finalize and review SRS/SDS/AC/STS before implementation"],
        ["Submission version","No maintenance main SHA yet","Replace draft with complete, self-contained evidence after release"],
    ],[40,66,72]),
    p("D-02 Technical debt - separate from defects",H2),
    table(["Deferred engineering work / impact","Priority","Disposition"],[
        ["STS table does not name the four new #20 service regressions, although executable coverage exists","Medium","Update STS traceability in the pre-code contract review"],
        ["UI and server quantity guidance can drift when a policy changes","Medium","Align UI guidance with a named server creation rule; boundary/API review"],
        ["Historical deployment docs and unmerged evidence PRs complicate version lookup","Low","Add a dated current-release record, retaining old history"],
    ],[89,20,69]),
    PageBreak(),p("Part D - D-03 retrospective, contributions and limits",H1),
    p("Team-reviewable retrospective draft",H2),
    p("<b>What helped:</b> Issue #20 retained a test-only RED commit, a separate fix and reviewed release. Those records let us verify the baseline without changing the live service."),
    p("<b>What hurt:</b> Traceability is spread across unmerged documentation PRs and historical deployment records, so identifying the accepted version required checking several sources."),
    p("<b>What will change:</b> Before implementation, record one approved CR and reviewed contract version. Before Final Delivery, Ploychanok reconciles STS and the current release table against CI and partner evidence."),
    p("Contributions - completed preparation versus planned work",H2),
    table(["Member","Recorded preparation / planned role"],[
        ["Natsumi Takagi / 67070505202","Supervised Codex proposal, source collection and readiness preparation; obtains TA approval and supervises later authorized work."],
        ["Ploychanok Imsuwan / 67070505205","Authored the existing baseline correction/release. New Lab 7 contract/code review is planned, not claimed as completed."],
    ],[55,123]),
    p("AI-use declaration",H2),
    p("Codex assisted with reading the handout, checking repository history, drafting the proposed change/impact analysis and collecting dated GitHub metrics. No instructor approval, teammate review, new-rule RED/GREEN, implementation, release or sign-off has been invented. Both students must verify this draft and perform their recorded contributions before final submission."),
    p("Known limitations",H2),
    p("Baseline partner acceptance is a copied message recorded by the Product Team in PR #18; this agent did not contact the partner or issue an acceptance decision. Parts A/B cannot be completed until TA approval and contract review occur. Part C is a baseline snapshot, not a maintenance-release measurement. Readiness is NOT READY until the approved changed and preserved behavior has passed through the reviewed delivery process."),
    p("Next concrete action",H2),
    p("Send "+link("Issue #23","/issues/23")+" to the instructor/TA for a decision on the proposed rule. Record the approved rule, approver, date and evidence; then finalize/review the contract before any business-rule implementation. The detailed Thai request and complete impact/STS tables are in docs/labs/lab-07/change-request.md."),
]

OUT.parent.mkdir(parents=True,exist_ok=True)
doc=SimpleDocTemplate(str(OUT),pagesize=A4,leftMargin=16*mm,rightMargin=16*mm,
                      topMargin=16*mm,bottomMargin=18*mm,
                      title="Lab 7 Preparation - TH-039 Sec 1 - NOT APPROVED",
                      author="Natsumi Takagi and Ploychanok Imsuwan")
doc.build(story,onFirstPage=footer,onLaterPages=footer)
print(OUT)
