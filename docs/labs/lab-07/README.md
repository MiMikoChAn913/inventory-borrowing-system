# Lab 7 preparation - TH-039 / section 1

**Proposal only. Not approved, not implemented, not a completed submission.**

The student confirmed that no topic has instructor/TA approval. [Issue #23](https://github.com/MiMikoChAn913/inventory-borrowing-system/issues/23) proposes changing newly submitted borrow requests from the existing quantity rule to a maximum of three units per request, while preserving historical requests and the existing lifecycle.

## Reviewable preparation

- [Change request, exact old/new behavior, impact analysis, AC/STS and Thai TA request](change-request.md)
- [Proposed v1.1 engineering contract supplement - not active](../../sprints/sprint-1/contract-v1.1-lab07-proposed.md)
- [Five dated baseline metrics and complete source lists](evidence/metrics/metrics.md)
- [Readiness, technical debt, retrospective draft and contributions](readiness.md)
- [Seven-page preparation PDF, Parts A-D](../../../output/pdf/lab7_sec1_พวกพี่ชอบบิด_PREPARATION.pdf)

The accepted pre-change main is `7a737a44a38eb9334fa11f28202bbb878967a95e`, revision `inventory-borrowing-00007-kxx`. The preparation starts from staging `de4ff936b11a66c116ba2656993fbdd61761623f`, which has the same Git tree. Baseline CI reports 10 unit and 6 PostgreSQL integration tests passing. These are existing results, not new-rule GREEN evidence.

## Next gates

1. The student sends Issue #23/the prepared request to the instructor or TA. Retain the exact approved rule, approver, date and actual evidence. No message has been sent by the agent.
2. Finalize the affected SRS, Feature/System SDS, AC and STS, then obtain a substantive teammate review before code.
3. Preserve an actual failing new-rule test on the pre-change implementation, then implement in a separate commit and retain GREEN plus all regressions.
4. Review into staging and main, deploy through the existing pipeline, verify changed and preserved public behavior, and record the actual maintenance release.
5. Refresh metrics and replace the preparation PDF with the completed self-contained submission. Do not submit this draft as finished work.

## Reproduce the preparation

From the repository root, with an authenticated GitHub CLI and Python:

```powershell
python scripts/collect_lab7_metrics.py
python scripts/generate_lab7_preparation_pdf.py
```

The collector only reads GitHub. It paginates list endpoints and records the observation window, definitions, source lists and selected CI summaries. The PDF generator requires ReportLab and Windows Tahoma fonts. It deliberately checks the expected baseline SHA so a later release requires updating the proposal and renderer rather than silently relabeling old evidence. Review regenerated metrics and render/inspect every PDF page before use.
