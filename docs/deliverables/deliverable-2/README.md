# Deliverable 2 report preparation

Status: **NOT READY FOR SUBMISSION**. Working source is `dea32fd9d3fbfc620a38dbe8b6c6f538fa35a06a` from PR #32; PR #30/#32 were open at this snapshot. The main snapshot `3466cce` contains the Lab 7 release but not an integrated Sprint 2/3 candidate.

This documentation branch continues Ploychanok's source report. Natsumi/Codex reconciled source/release status, corrected contributions, retained actual historical test versions, added independently checked source CI and an explicit BR-07 verification gap, and generated page navigation plus a self-contained PDF with all source appendices.

## Verified source checks

- PR #30 source `56228db`: CI 46266987968, 25 unit + 15 PostgreSQL integration tests pass.
- PR #32 source `dea32fd`: CI-only workflow_dispatch 46268968707, 29 unit + 19 PostgreSQL integration pass; production build, deployment-script check and Docker build pass.
- Local reviewer unit re-run: 29/29 pass.
- Selected original CI output and snapshot metadata are under `evidence/`. No credentials are included.

These feature-source results are not a main release, deployment, teammate acceptance or a completed manual UI check.

## Regenerate

```powershell
python scripts/render_d2_pdf.py
```

The renderer uses the existing Node HTML assembler, bundled Node, and Python ReportLab/pypdf with embedded Windows Tahoma fonts. It builds the contents until page navigation stabilizes, renders System SDS diagrams, and adds page numbers/bookmarks. It performs no deployment or account login. Render the resulting PDF to PNG and inspect every page before delivery.

## Finish the submission

1. Substantively review PR #30/#32; resolve findings and retain exact review/CI/merge evidence.
2. Preserve an identifiable Sprint 2 release on main, then the integrated Sprint 3-progress main candidate.
3. Deploy via the existing pipeline; record actual main SHA, image digest, revision, version endpoint and run.
4. Capture two Sprint 2 feature journeys, one implemented Sprint 3 workflow, Sprint 1 continuity, backend denial and rule-rejection evidence on that version.
5. Demonstrate same-record persistence after a real restart/redeploy; a new login alone is not that proof.
6. Run deployed UI/manual checks, reconcile complete AC status, and retain uncovered/planned CSV, audit and hardening work with owners/dates.
7. Replace PREPARATION status only after evidence is complete; regenerate and inspect the final PDF. Do not silently relabel branch logs as main results.

The submission deadline in the supplied handout is 29 November 2026 at 23:59 ICT; core Sprint 2 completion and integrated candidate are checkpoint prerequisites, not tasks to defer to the final 13 December deadline.
