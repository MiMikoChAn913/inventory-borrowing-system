"""Collect dated, read-only GitHub evidence for Lab 7; never deploy or mutate GitHub.

Requires an authenticated gh CLI. All list endpoints are paginated. Counts refer
to one repository and the stated observation window; CI counts use distinct run
IDs and the latest attempt visible at collection time.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone, timedelta
import json
from pathlib import Path
import re
import subprocess

ICT = timezone(timedelta(hours=7))
ROOT = Path(__file__).resolve().parents[1]


def gh(*args):
    result = subprocess.run(["gh", *args], check=True, capture_output=True,
                            encoding="utf-8", errors="strict")
    return result.stdout


def api(endpoint):
    return json.loads(gh("api", endpoint))


def pages(endpoint, key=None):
    batches = json.loads(gh("api", "--paginate", "--slurp", endpoint))
    return [item for batch in batches for item in (batch[key] if key else batch)]


def instant(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00")) if value else None


def table(headers, rows):
    def clean(value):
        return str(value).replace("|", "\\|").replace("\n", " ")
    return "\n".join([
        "| " + " | ".join(map(clean, headers)) + " |",
        "|" + "---|" * len(headers),
        *["| " + " | ".join(map(clean, row)) + " |" for row in rows],
    ])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", default="MiMikoChAn913/inventory-borrowing-system")
    parser.add_argument("--since", default="2026-11-01T00:00:00+07:00")
    parser.add_argument("--output", type=Path,
                        default=ROOT / "docs/labs/lab-07/evidence/metrics")
    args = parser.parse_args()
    start = instant(args.since)
    cutoff = datetime.now(timezone.utc)
    if not start or start.tzinfo is None or start > cutoff:
        raise ValueError("--since must be a timezone-aware date before the snapshot")
    args.output.mkdir(parents=True, exist_ok=True)
    prefix = f"repos/{args.repo}"

    def within(value):
        timestamp = instant(value)
        return timestamp is not None and start <= timestamp <= cutoff

    def save(name, value):
        (args.output / name).write_text(json.dumps(value, ensure_ascii=False, indent=2)
                                        + "\n", encoding="utf-8")

    raw_issues = pages(prefix + "/issues?state=all&per_page=100")
    raw_pulls = pages(prefix + "/pulls?state=all&per_page=100")
    raw_ci = pages(prefix + "/actions/workflows/ci-docker.yml/runs?per_page=100",
                   "workflow_runs")
    issues = [{k: item.get(k) for k in
               ("number", "title", "state", "state_reason", "created_at", "closed_at", "html_url")}
              | {"labels": [label["name"] for label in item["labels"]]}
              for item in raw_issues if "pull_request" not in item]
    pulls = [{k: item.get(k) for k in
              ("number", "title", "state", "created_at", "merged_at", "html_url")}
             | {"target": item["base"]["ref"]} for item in raw_pulls]
    ci = [{k: run.get(k) for k in
           ("id", "run_attempt", "created_at", "head_branch", "head_sha", "event",
            "status", "conclusion", "html_url")}
          for run in raw_ci if within(run["created_at"])]
    completed = [issue for issue in issues if within(issue["closed_at"])
                 and issue["state"] == "closed" and issue["state_reason"] == "completed"]
    other_closed = [issue for issue in issues if within(issue["closed_at"])
                    and issue["state"] == "closed" and issue["state_reason"] != "completed"]
    merged = [pr for pr in pulls if within(pr["merged_at"])]
    defects = [issue for issue in issues if within(issue["created_at"])
               and {"uat", "bug"}.issubset(issue["labels"])]
    outcomes = dict(sorted(Counter(run["conclusion"] or run["status"] for run in ci).items()))

    main_sha = api(prefix + "/commits/main")["sha"]
    deployments = pages(prefix + "/actions/workflows/deploy.yml/runs?per_page=100",
                        "workflow_runs")
    baseline = next(run for run in deployments if run["head_sha"] == main_sha
                    and run["head_branch"] == "main" and run["conclusion"] == "success"
                    and within(run["created_at"]))
    run_id = baseline["id"]
    jobs = pages(prefix + f"/actions/runs/{run_id}/jobs?per_page=100", "jobs")
    test_job = next(job for job in jobs if job["name"].endswith("test-and-docker"))
    deploy_job = next(job for job in jobs if job["name"] == "deploy")
    test_log = gh("run", "view", str(run_id), "--repo", args.repo,
                  "--job", str(test_job["id"]), "--log")
    deploy_log = gh("run", "view", str(run_id), "--repo", args.repo,
                    "--job", str(deploy_job["id"]), "--log")
    suites, current = [], None
    for line in test_log.splitlines():
        match = re.search(r"\b(tests|pass|fail|cancelled|skipped)\s+(\d+)\s*$", line)
        if not match:
            continue
        key, number = match.group(1), int(match.group(2))
        if key == "tests":
            current = {"tests": number}
            suites.append(current)
        elif current is not None:
            current[key] = number
    if len(suites) != 2 or any(set(suite) != {"tests", "pass", "fail", "cancelled", "skipped"}
                               for suite in suites):
        raise ValueError("Expected complete summaries for unit and integration suites")
    for suite in suites:
        if suite["tests"] != sum(suite[k] for k in ("pass", "fail", "cancelled", "skipped")):
            raise ValueError("Test counts do not reconcile")
    totals = {key: sum(suite[key] for suite in suites) for key in suites[0]}
    revision = re.search(r"Service \[inventory-borrowing\] revision \[([^]]+)\]", deploy_log)
    image = re.search(r"Deployed (\S+@sha256:[0-9a-f]{64}) to (https://\S+)", deploy_log)
    if not revision or not image:
        raise ValueError("Cannot substantiate the baseline revision and immutable image")
    # Reusable workflow logs can label every line UNKNOWN STEP. Match test
    # summaries/case names rather than relying on the human-readable step name.
    selected_tests = [line for line in test_log.splitlines() if
                      re.search(r"\b(?:tests|pass|fail|cancelled|skipped)\s+\d+\s*$|(?:✔|✖)\s+(?:AC-|BR-)", line)]
    if len([line for line in selected_tests if re.search(r"\btests\s+\d+\s*$", line)]) != 2:
        raise ValueError("Selected evidence must contain both actual test summaries")
    selected_deploy = [line for line in deploy_log.splitlines() if
                       "Service [inventory-borrowing] revision [" in line or
                       re.search(r"Deployed \S+@sha256:", line) or "PASS " in line]
    (args.output / "baseline-test-summary.log").write_text(
        f"Source: {baseline['html_url']}/job/{test_job['id']}\nCommit: {main_sha}\n"
        "Command recorded by workflow: pnpm test\n\n" + "\n".join(selected_tests) + "\n",
        encoding="utf-8")
    (args.output / "baseline-deployment-summary.log").write_text(
        "\n".join(selected_deploy) + "\n", encoding="utf-8")
    snapshot = {
        "repository": args.repo, "window_start": start.isoformat(),
        "snapshot_utc": cutoff.isoformat(), "snapshot_ict": cutoff.astimezone(ICT).isoformat(),
        "scope": "Baseline/pre-change snapshot; no Lab 7 implementation or new-release result claimed",
        "baseline": {"commit": main_sha, "run_id": run_id, "run_url": baseline["html_url"],
                     "revision": revision.group(1), "image": image.group(1), "url": image.group(2),
                     "test_job_id": test_job["id"], "deploy_job_id": deploy_job["id"],
                     "unit": suites[0], "integration": suites[1], "totals": totals},
        "metrics": {"completed_issues": len(completed), "merged_prs": len(merged),
                    "baseline_test_results": totals,
                    "uat_defects": {"total": len(defects),
                                    "open": sum(d["state"] == "open" for d in defects),
                                    "closed": sum(d["state"] == "closed" for d in defects)},
                    "ci_run_outcomes": outcomes},
        "definitions": {
            "completed_issues": "Non-PR Issues closed as completed inside the window; other closure reasons excluded",
            "merged_prs": "PRs merged inside the window, all target branches; list records targets",
            "baseline_test_results": "Unit + PostgreSQL integration results from one named main-release run",
            "uat_defects": "Issues opened in the window with both uat and bug labels; closed is a tracker state, not proof of partner acceptance",
            "ci_run_outcomes": "ci-docker.yml only, all branches/events, distinct run IDs created in window, latest attempt/conclusion observed; cancelled and nonterminal runs retained",
        },
    }
    save("snapshot.json", snapshot)
    save("issue-source.json", {"all_non_pr_issues": issues, "completed_in_window": completed,
                                "other_closures_in_window": other_closed, "uat_defects": defects})
    save("pr-source.json", {"all_prs": pulls, "merged_in_window": merged})
    save("ci-source.json", {"workflow": "ci-docker.yml", "runs": ci})
    save("baseline-source.json", {"main_commit": main_sha,
                                   "run": {k: baseline[k] for k in
                                           ("id", "head_sha", "event", "created_at", "updated_at", "conclusion", "html_url")},
                                   "jobs": [{k: job.get(k) for k in ("id", "name", "conclusion", "started_at", "completed_at", "html_url")}
                                            for job in jobs]})
    rows = [
        ["M-01 Completed Issues", len(completed), snapshot["definitions"]["completed_issues"], "C-01"],
        ["M-02 Merged PRs", len(merged), snapshot["definitions"]["merged_prs"], "C-02"],
        ["M-03 Baseline tests", f"{totals['pass']} pass / {totals['fail']} fail / {totals['skipped']} skip", snapshot["definitions"]["baseline_test_results"] + f"; {main_sha[:12]}, run {run_id}", "C-03"],
        ["M-04 UAT defects", f"{snapshot['metrics']['uat_defects']['open']} open / {snapshot['metrics']['uat_defects']['closed']} closed", snapshot["definitions"]["uat_defects"], "C-04"],
        ["M-05 CI outcomes", "; ".join(f"{name}: {count}" for name, count in outcomes.items()), snapshot["definitions"]["ci_run_outcomes"], "C-05"],
    ]
    report = ["# Lab 7 dated baseline metrics", "",
              f"Repository: https://github.com/{args.repo}",
              f"Window: {start.isoformat()} through {snapshot['snapshot_ict']} (ICT), inclusive.",
              "This is a baseline/pre-change snapshot, not a Lab 7 release result.", "",
              table(["Metric", "Value", "Definition / scope", "Evidence"], rows), "",
              "## C-01 Completed Issues", "",
              table(["Issue", "Title", "Closed (UTC)", "Reason"],
                    [[f"#{i['number']}", i["title"], i["closed_at"], i["state_reason"]] for i in completed]), "",
              "Other closures excluded: " + (", ".join(f"#{i['number']}: {i['state_reason']}" for i in other_closed) or "none"), "",
              "## C-02 Merged PRs", "",
              table(["PR", "Title", "Merged (UTC)", "Target"],
                    [[f"#{pr['number']}", pr["title"], pr["merged_at"], pr["target"]] for pr in merged]), "",
              "## C-03 Baseline automated tests", "",
              f"Commit `{main_sha}`; run {run_id}; command `pnpm test`.",
              table(["Suite", "Tests", "Pass", "Fail", "Skip", "Cancelled"],
                    [[name, *[suite[k] for k in ("tests", "pass", "fail", "skipped", "cancelled")]]
                     for name, suite in zip(["Unit", "PostgreSQL integration"], suites)]),
              "See baseline-test-summary.log for the actual selected CI output.", "",
              "## C-04 UAT defect tracker status", "",
              table(["Issue", "Status", "Closed (UTC)", "Source"],
                    [[f"#{d['number']}", d["state"], d["closed_at"], d["html_url"]] for d in defects]), "",
              "Closed counts do not independently establish acceptance; retain the partner's retest/acceptance record separately.", "",
              "## C-05 CI source list", "",
              table(["Run ID", "Created (UTC)", "Branch", "Event", "Attempt", "Outcome"],
                    [[r["id"], r["created_at"], r["head_branch"], r["event"], r["run_attempt"], r["conclusion"] or r["status"]] for r in ci]), "",
              "## Interpretation (under 100 words)", "",
              "The baseline suites are green and the UAT tracker has no open defect, but the ownership defect in Issue #20 shows that a small validation-order change can affect access behavior. Preserve the full existing unit and PostgreSQL suite while adding creation-limit boundary tests; do not place a new-request cap in the shared availability check used by historical approvals. Owner: Natsumi, with Ploychanok reviewing the contract before implementation and the regression evidence before release. Refresh this snapshot against the eventual maintenance-release SHA before submission.", ""]
    (args.output / "metrics.md").write_text("\n".join(report), encoding="utf-8")
    print(json.dumps({"snapshot_ict": snapshot["snapshot_ict"], "baseline": snapshot["baseline"],
                       "metrics": snapshot["metrics"], "output": str(args.output)},
                      ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
