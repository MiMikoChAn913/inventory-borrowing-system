# Lab 7 dated baseline metrics

Repository: https://github.com/MiMikoChAn913/inventory-borrowing-system
Window: 2026-11-01T00:00:00+07:00 through 2026-11-29T17:49:12.666122+07:00 (ICT), inclusive.
This is a baseline/pre-change snapshot, not a Lab 7 release result.

| Metric | Value | Definition / scope | Evidence |
|---|---|---|---|
| M-01 Completed Issues | 4 | Non-PR Issues closed as completed inside the window; other closure reasons excluded | C-01 |
| M-02 Merged PRs | 9 | PRs merged inside the window, all target branches; list records targets | C-02 |
| M-03 Baseline tests | 16 pass / 0 fail / 0 skip | Unit + PostgreSQL integration results from one named main-release run; 7a737a44a38e, run 46029433147 | C-03 |
| M-04 UAT defects | 0 open / 1 closed | Issues opened in the window with both uat and bug labels; closed is a tracker state, not proof of partner acceptance | C-04 |
| M-05 CI outcomes | cancelled: 2; failure: 1; success: 25 | ci-docker.yml only, all branches/events, distinct run IDs created in window, latest attempt/conclusion observed; cancelled and nonterminal runs retained | C-05 |

## C-01 Completed Issues

| Issue | Title | Closed (UTC) | Reason |
|---|---|---|---|
| #20 | [UAT] UAT-06: return of another borrower's non-approved request answers 409 instead of 403 | 2026-11-27T15:57:27Z | completed |
| #13 | Add visible release footer for Lab 5 deployment evidence | 2026-11-20T18:36:49Z | completed |
| #9 | Fix Cloud Run job Cloud SQL flag in deploy script | 2026-11-14T17:04:27Z | completed |
| #6 | Document the team collaboration workflow | 2026-11-13T03:25:17Z | completed |

Other closures excluded: none

## C-02 Merged PRs

| PR | Title | Merged (UTC) | Target |
|---|---|---|---|
| #22 | release: Lab 6 UAT fix for Issue #20 (return ownership check) | 2026-11-27T15:57:25Z | main |
| #21 | fix(#20): return checks ownership before state (UAT-06 finding) | 2026-11-27T15:03:20Z | staging |
| #16 | Document verified Lab 5 deployment evidence | 2026-11-21T13:24:30Z | staging |
| #15 | Release visible Lab 5 CI/CD badge | 2026-11-20T18:36:47Z | main |
| #14 | Add visible Lab 5 release badge | 2026-11-15T15:13:29Z | staging |
| #11 | Release Cloud Run job deployment fix | 2026-11-14T17:04:25Z | main |
| #10 | Fix Cloud Run job Cloud SQL flag | 2026-11-14T15:47:07Z | staging |
| #8 | release: promote collaboration workflow to main | 2026-11-13T03:25:15Z | main |
| #7 | docs: add team contribution workflow | 2026-11-13T03:07:35Z | staging |

## C-03 Baseline automated tests

Commit `7a737a44a38eb9334fa11f28202bbb878967a95e`; run 46029433147; command `pnpm test`.
| Suite | Tests | Pass | Fail | Skip | Cancelled |
|---|---|---|---|---|---|
| Unit | 10 | 10 | 0 | 0 | 0 |
| PostgreSQL integration | 6 | 6 | 0 | 0 | 0 |
See baseline-test-summary.log for the actual selected CI output.

## C-04 UAT defect tracker status

| Issue | Status | Closed (UTC) | Source |
|---|---|---|---|
| #20 | closed | 2026-11-27T15:57:27Z | https://github.com/MiMikoChAn913/inventory-borrowing-system/issues/20 |

Closed counts do not independently establish acceptance; retain the partner's retest/acceptance record separately.

## C-05 CI source list

| Run ID | Created (UTC) | Branch | Event | Attempt | Outcome |
|---|---|---|---|---|---|
| 46252417443 | 2026-11-29T10:27:36Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 46250118250 | 2026-11-29T10:00:10Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 46250066598 | 2026-11-29T09:59:32Z | docs/17-lab6-uat-handoff | pull_request | 1 | cancelled |
| 46030169398 | 2026-11-27T16:02:33Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 46022441753 | 2026-11-27T15:10:03Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 46021723871 | 2026-11-27T15:05:17Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 46021446652 | 2026-11-27T15:03:28Z | staging | pull_request | 1 | success |
| 46016562189 | 2026-11-27T14:30:35Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 46016149386 | 2026-11-27T14:27:49Z | fix/20-return-ownership-before-state | pull_request | 1 | success |
| 45590316641 | 2026-11-25T09:57:24Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 45590214854 | 2026-11-25T09:56:43Z | docs/17-lab6-uat-handoff | pull_request | 1 | cancelled |
| 45007000732 | 2026-11-22T09:19:48Z | docs/lab5-captured-evidence | pull_request | 1 | success |
| 45004085573 | 2026-11-22T08:42:50Z | docs/lab5-captured-evidence | pull_request | 1 | success |
| 44872050019 | 2026-11-21T05:41:31Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 44871426561 | 2026-11-21T05:33:23Z | docs/17-lab6-uat-handoff | pull_request | 1 | success |
| 44796415143 | 2026-11-20T18:49:38Z | docs/lab5-evidence | pull_request | 1 | success |
| 43728682895 | 2026-11-15T15:13:35Z | staging | pull_request | 1 | success |
| 43619663615 | 2026-11-14T17:10:36Z | feat/release-footer | pull_request | 1 | success |
| 43618860017 | 2026-11-14T17:02:06Z | evidence/ci-gate-failure | pull_request | 1 | failure |
| 43612043148 | 2026-11-14T15:47:15Z | staging | pull_request | 1 | success |
| 43587497804 | 2026-11-14T10:54:49Z | fix/cloud-run-job-cloudsql-flag | pull_request | 1 | success |
| 43357065083 | 2026-11-13T03:09:40Z | staging | pull_request | 1 | success |
| 43352359956 | 2026-11-13T02:27:59Z | docs/issue-6-collaboration-workflow | pull_request | 1 | success |
| 43351393425 | 2026-11-13T02:19:53Z | dependabot/npm_and_yarn/supertest-7.3.2 | pull_request | 1 | success |
| 43351369458 | 2026-11-13T02:19:42Z | dependabot/npm_and_yarn/zod-4.6.7 | pull_request | 1 | success |
| 43351342010 | 2026-11-13T02:19:29Z | dependabot/npm_and_yarn/express-5.3.0 | pull_request | 1 | success |
| 43351308840 | 2026-11-13T02:19:13Z | dependabot/npm_and_yarn/vite-8.3.7 | pull_request | 1 | success |
| 43351279678 | 2026-11-13T02:18:59Z | dependabot/npm_and_yarn/react-dom-19.3.1 | pull_request | 1 | success |

## Interpretation (under 100 words)

The baseline suites are green and the UAT tracker has no open defect, but the ownership defect in Issue #20 shows that a small validation-order change can affect access behavior. Preserve the full existing unit and PostgreSQL suite while adding creation-limit boundary tests; do not place a new-request cap in the shared availability check used by historical approvals. Owner: Natsumi, with Ploychanok reviewing the contract before implementation and the regression evidence before release. Refresh this snapshot against the eventual maintenance-release SHA before submission.
