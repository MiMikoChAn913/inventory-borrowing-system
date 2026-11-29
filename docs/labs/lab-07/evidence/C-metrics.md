# Lab 7 Part C metrics

Repository: https://github.com/MiMikoChAn913/inventory-borrowing-system
Observation window: 2026-11-01 00:00 ICT to snapshot 2026-11-29 20:38 ICT (inclusive). Release under test: `3466cce`, Deploy demo run 46267502548.

| Metric | Value |
|---|---|
| M-01 Issues closed in window | 5 (5 completed, 0 other) |
| M-02 PRs merged in window | 11 (main 5, staging 6) |
| M-03 Tests on release run | unit 14/14 pass, 0 fail, 0 skip; integration 10/10 pass, 0 fail, 0 skip |
| M-04 UAT defects opened in window (labels uat+bug) | 1 opened, 1 closed, 0 open |
| M-05 ci-docker.yml runs in window | 37: success 33, failure 2, cancelled 2 |

## M-01 Issues closed

| Issue | Title | Closed | Reason |
|---|---|---|---|
| #23 | [Lab 7] CR-L7-01: cap new borrow requests at 3 units | 2026-11-29 20:26 ICT | completed |
| #20 | [UAT] UAT-06: return of another borrower's non-approved request answers 409 instead of 403 | 2026-11-27 22:57 ICT | completed |
| #13 | Add visible release footer for Lab 5 deployment evidence | 2026-11-21 01:36 ICT | completed |
| #9 | Fix Cloud Run job Cloud SQL flag in deploy script | 2026-11-15 00:04 ICT | completed |
| #6 | Document the team collaboration workflow | 2026-11-13 10:25 ICT | completed |

## M-02 PRs merged

| PR | Title | Merged | Target |
|---|---|---|---|
| #31 | release: Lab 7 CR-L7-01 - cap new borrow requests at 3 units (#23) | 2026-11-29 20:26 ICT | main |
| #25 | feat(#23): cap new borrow requests at 3 units (Lab 7 CR-L7-01) | 2026-11-29 20:17 ICT | staging |
| #22 | release: Lab 6 UAT fix for Issue #20 (return ownership check) | 2026-11-27 22:57 ICT | main |
| #21 | fix(#20): return checks ownership before state (UAT-06 finding) | 2026-11-27 22:03 ICT | staging |
| #16 | Document verified Lab 5 deployment evidence | 2026-11-21 20:24 ICT | staging |
| #15 | Release visible Lab 5 CI/CD badge | 2026-11-21 01:36 ICT | main |
| #14 | Add visible Lab 5 release badge | 2026-11-15 22:13 ICT | staging |
| #11 | Release Cloud Run job deployment fix | 2026-11-15 00:04 ICT | main |
| #10 | Fix Cloud Run job Cloud SQL flag | 2026-11-14 22:47 ICT | staging |
| #8 | release: promote collaboration workflow to main | 2026-11-13 10:25 ICT | main |
| #7 | docs: add team contribution workflow | 2026-11-13 10:07 ICT | staging |

## M-04 UAT defects

| Issue | Title | Opened | State | Closed |
|---|---|---|---|---|
| #20 | [UAT] UAT-06: return of another borrower's non-approved request answers 409 instead of 403 | 2026-11-27 21:26 ICT | closed | 2026-11-27 22:57 ICT |

## M-05 CI runs (ci-docker.yml, all branches and events)

| Run ID | Created | Branch | Event | Outcome |
|---|---|---|---|---|
| 46266987968 | 2026-11-29 20:21 ICT | feature/26-27-sprint-2 | pull_request | success |
| 46266727586 | 2026-11-29 20:18 ICT | staging | pull_request | success |
| 46266521904 | 2026-11-29 20:15 ICT | feature/26-27-sprint-2 | pull_request | success |
| 46265903964 | 2026-11-29 20:08 ICT | feat/23-request-cap-3 | pull_request | success |
| 46263244026 | 2026-11-29 19:37 ICT | feat/23-request-cap-3 | pull_request | failure |
| 46263103247 | 2026-11-29 19:35 ICT | feat/23-request-cap-3 | pull_request | success |
| 46257233535 | 2026-11-29 18:26 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46255589512 | 2026-11-29 18:06 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46255372588 | 2026-11-29 18:03 ICT | docs/lab7-preparation | pull_request | success |
| 46252417443 | 2026-11-29 17:27 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46250118250 | 2026-11-29 17:00 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46250066598 | 2026-11-29 16:59 ICT | docs/17-lab6-uat-handoff | pull_request | cancelled |
| 46030169398 | 2026-11-27 23:02 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46022441753 | 2026-11-27 22:10 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46021723871 | 2026-11-27 22:05 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46021446652 | 2026-11-27 22:03 ICT | staging | pull_request | success |
| 46016562189 | 2026-11-27 21:30 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 46016149386 | 2026-11-27 21:27 ICT | fix/20-return-ownership-before-state | pull_request | success |
| 45590316641 | 2026-11-25 16:57 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 45590214854 | 2026-11-25 16:56 ICT | docs/17-lab6-uat-handoff | pull_request | cancelled |
| 45007000732 | 2026-11-22 16:19 ICT | docs/lab5-captured-evidence | pull_request | success |
| 45004085573 | 2026-11-22 15:42 ICT | docs/lab5-captured-evidence | pull_request | success |
| 44872050019 | 2026-11-21 12:41 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 44871426561 | 2026-11-21 12:33 ICT | docs/17-lab6-uat-handoff | pull_request | success |
| 44796415143 | 2026-11-21 01:49 ICT | docs/lab5-evidence | pull_request | success |
| 43728682895 | 2026-11-15 22:13 ICT | staging | pull_request | success |
| 43619663615 | 2026-11-15 00:10 ICT | feat/release-footer | pull_request | success |
| 43618860017 | 2026-11-15 00:02 ICT | evidence/ci-gate-failure | pull_request | failure |
| 43612043148 | 2026-11-14 22:47 ICT | staging | pull_request | success |
| 43587497804 | 2026-11-14 17:54 ICT | fix/cloud-run-job-cloudsql-flag | pull_request | success |
| 43357065083 | 2026-11-13 10:09 ICT | staging | pull_request | success |
| 43352359956 | 2026-11-13 09:27 ICT | docs/issue-6-collaboration-workflow | pull_request | success |
| 43351393425 | 2026-11-13 09:19 ICT | dependabot/npm_and_yarn/supertest-7.3.2 | pull_request | success |
| 43351369458 | 2026-11-13 09:19 ICT | dependabot/npm_and_yarn/zod-4.6.7 | pull_request | success |
| 43351342010 | 2026-11-13 09:19 ICT | dependabot/npm_and_yarn/express-5.3.0 | pull_request | success |
| 43351308840 | 2026-11-13 09:19 ICT | dependabot/npm_and_yarn/vite-8.3.7 | pull_request | success |
| 43351279678 | 2026-11-13 09:18 ICT | dependabot/npm_and_yarn/react-dom-19.3.1 | pull_request | success |
