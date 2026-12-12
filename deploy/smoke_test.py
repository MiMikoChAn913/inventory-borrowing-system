#!/usr/bin/env python3
import csv
import http.cookiejar
import io
import json
import os
import sys
import urllib.error
import urllib.request
import uuid


REPORT_PATH = "/api/reports/utilization"
CSV_PATH = REPORT_PATH + ".csv"
CSV_HEADER = [
    "itemId", "name", "totalQuantity", "availableQuantity", "onLoanQuantity", "consistent",
    "PENDING", "APPROVED", "REJECTED", "RETURN_REQUESTED", "RETURNED", "overdueCount",
]


def read(opener, url, path, method="GET", payload=None):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        f"{url.rstrip('/')}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json"},
    )
    with opener.open(request, timeout=20) as response:
        return response.status, response.headers, response.read().decode("utf-8")


def fetch(opener, url, path, method="GET", payload=None):
    status, _, body = read(opener, url, path, method, payload)
    return status, json.loads(body) if body else None


def expect_denied(opener, url, path, expected):
    try:
        status, _, _ = read(opener, url, path)
    except urllib.error.HTTPError as error:
        with error:
            status = error.code
    assert status == expected, f"{path}: expected HTTP {expected}, got {status}"


def smoke_accounts():
    for prefix, role in [("SMOKE_CUSTODIAN", "CUSTODIAN"), ("SMOKE_BORROWER", "BORROWER"), ("SMOKE", None)]:
        email = os.environ.get(f"{prefix}_EMAIL")
        password = os.environ.get(f"{prefix}_PASSWORD")
        if bool(email) != bool(password):
            raise RuntimeError(f"Set both {prefix}_EMAIL and {prefix}_PASSWORD, or neither.")
        if email and password:
            yield role, email, password


def check_reports(opener, url, role):
    if role == "CUSTODIAN":
        status, report = fetch(opener, url, REPORT_PATH)
        assert status == 200 and isinstance(report["items"], list) and isinstance(report["totals"], dict)
        status, headers, body = read(opener, url, CSV_PATH)
        assert status == 200 and headers.get_content_type() == "text/csv"
        assert headers.get_content_disposition() == "attachment"
        rows = csv.reader(io.StringIO(body, newline=""), strict=True)
        assert next(rows, None) == CSV_HEADER, "Unexpected utilization CSV header"
        assert all(len(row) == len(CSV_HEADER) for row in rows), "Invalid utilization CSV row"
        print("PASS Custodian utilization report and CSV download")
    else:
        assert role == "BORROWER"
        expect_denied(opener, url, REPORT_PATH, 403)
        expect_denied(opener, url, CSV_PATH, 403)
        print("PASS Borrower denied utilization report and CSV")


def check_history(opener, url, role, request_id):
    status, result = fetch(opener, url, f"/api/borrow-requests/{request_id}/events")
    assert status == 200 and isinstance(result["events"], list)
    events = result["events"]
    if not events:
        print(f"SKIP {role} audit history contents: configured request has no recorded events")
        return False
    assert all(event["requestId"] == request_id and event["actorId"] and event["toStatus"] for event in events)
    timestamps = [event["createdAt"] for event in events]
    assert timestamps == sorted(timestamps), "Audit events are out of order"
    print(f"PASS {role} audit history read for the configured test request")
    return True


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: smoke_test.py SERVICE_URL")
    url = sys.argv[1]
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
    )
    # A rollback can target an image built before the Sprint 3 endpoints existed.
    rollback = os.environ.get("ROLLBACK") == "true"
    require_sprint3 = os.environ.get("SMOKE_REQUIRE_SPRINT3") == "true"
    if rollback and require_sprint3:
        raise ValueError("SMOKE_REQUIRE_SPRINT3 cannot be used while rolling back.")

    status, health = fetch(opener, url, "/api/health")
    assert status == 200 and health["status"] == "ok"
    status, ready = fetch(opener, url, "/api/ready")
    assert status == 200 and ready["db"] == "connected"
    status, version = fetch(opener, url, "/api/version")
    expected_commit = os.environ.get("SMOKE_EXPECTED_COMMIT")
    if not expected_commit and not rollback:
        expected_commit = os.environ.get("IMAGE_TAG")
    if expected_commit:
        assert version.get("commit") == expected_commit, "Deployed commit differs from expected commit"
        print("PASS deployed commit matches expected commit")
    print(f"INFO deployed commit {version.get('commit')} revision {version.get('revision')}")

    with opener.open(url, timeout=20) as response:
        html = response.read().decode("utf-8")
        assert response.status == 200 and "BorrowBox" in html

    # Set only for a known synthetic fixture; if checking as Borrower, that account must own it.
    fixture = os.environ.get("SMOKE_REQUEST_ID")
    request_id = str(uuid.UUID(fixture)) if fixture and not rollback else None
    if not rollback:
        expect_denied(opener, url, REPORT_PATH, 401)
        expect_denied(opener, url, CSV_PATH, 401)
        print("PASS anonymous access denied for utilization report and CSV")
        if request_id:
            expect_denied(opener, url, f"/api/borrow-requests/{request_id}/events", 401)
            print("PASS anonymous access denied for audit history")

    roles_checked = set()
    histories_read = set()
    for expected_role, email, password in smoke_accounts():
        status, login = fetch(
            opener, url, "/api/auth/login", "POST", {"email": email, "password": password}
        )
        assert status == 200 and login["user"]["email"] == email.lower()
        role = login["user"]["role"]
        assert expected_role is None or role == expected_role, "Smoke account role does not match its configuration"
        status, items = fetch(opener, url, "/api/items")
        assert status == 200 and isinstance(items["items"], list)
        if not rollback and role not in roles_checked:
            check_reports(opener, url, role)
            if request_id and check_history(opener, url, role, request_id):
                histories_read.add(role)
        fetch(opener, url, "/api/auth/logout", "POST")
        roles_checked.add(role)
        print("PASS login and authenticated inventory read")
    if not roles_checked:
        print("SKIP login: smoke credentials are not configured")
    if rollback:
        print("SKIP Sprint 3 checks on rollback image")
    else:
        if "CUSTODIAN" not in roles_checked:
            print("SKIP Custodian utilization report and CSV: Custodian credentials are not configured")
        if "BORROWER" not in roles_checked:
            print("SKIP Borrower utilization restrictions: Borrower credentials are not configured")
        if not request_id or not roles_checked:
            print("SKIP audit history: configure smoke credentials and SMOKE_REQUEST_ID for a synthetic request")
        if require_sprint3:
            assert roles_checked == {"CUSTODIAN", "BORROWER"}, "Sprint 3 requires credentials for both smoke roles"
            assert histories_read == roles_checked, "Sprint 3 requires a synthetic request with events readable by both roles"

    print("PASS health, readiness/database, and HTML")


if __name__ == "__main__":
    try:
        main()
    except (AssertionError, csv.Error, urllib.error.URLError, KeyError, ValueError) as error:
        print(f"FAIL smoke test: {error}", file=sys.stderr)
        raise SystemExit(1)
