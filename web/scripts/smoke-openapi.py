"""Exercise every documented operation against a running local synthetic Scour."""
import json
import re
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from uuid import uuid4

ORIGIN = "http://127.0.0.1:3102"
ROOT = Path(__file__).resolve().parents[1] / "public/openapi"
METHODS = {"get", "post", "put", "patch", "delete"}
FIXTURE_ID = "00000000-0000-4000-8000-000000000001"
NEEDS = {
    "needsVersion": 1, "level": "secondary", "area": {"kind": "area", "areaId": "kigali/gasabo"},
    "budget": {"kind": "limit", "amount": "300000", "currency": "RWF", "period": "per_term"},
    "mode": "day", "institutionTypes": None, "teachingLanguage": None, "modePriority": "essential",
    "unsupportedNeeds": [], "partialAcknowledgedForVersion": None,
}
TEXT = "Day secondary school in Kigali under 300000 RWF per term"
results = []

def call(method, path, expected, case, body=None, code=None):
    payload = json.dumps(body if body is not None else {}).encode() if method != "GET" else None
    req = Request(ORIGIN + path, data=payload, method=method, headers={
        "Origin": ORIGIN, "Content-Type": "application/json", "Accept": "application/json",
    })
    try:
        reply = urlopen(req, timeout=30)
    except HTTPError as error:
        reply = error
    with reply:
        raw = reply.read()
        parsed = json.loads(raw) if reply.headers.get_content_type() == "application/json" else {}
        actual_code = parsed.get("error", {}).get("code")
        ok = reply.status == expected and (code is None or code == actual_code)
        results.append(ok)
        print(f"{'PASS' if ok else 'FAIL'} {method} {path} | {case} | {reply.status} {actual_code or ''}".rstrip())
        if not ok:
            print(f"  Expected {expected} {code or ''}")
        return parsed

def user_operations():
    path = None
    for line in (ROOT / "user.yaml").read_text(encoding="utf-8").splitlines():
        if line == "components:":
            break
        if match := re.fullmatch(r"  (/\S+):", line):
            path = match[1]
        if path and (match := re.fullmatch(r"    (\w+):", line)) and match[1] in METHODS:
            yield match[1].upper(), path

def main():
    health = call("GET", "/api/health", 200, "database reachable")
    if health.get("environment") != "synthetic":
        raise SystemExit("Run this smoke check only against synthetic local Scour.")
    search = call("POST", "/api/v1/search", 200, "seeded catalogue search",
                  {"requestId": str(uuid4()), "needs": NEEDS})
    # Search passes even with zero results, so require a record for the linked demo.
    offering = next(iter(search.get("groups", {}).get("confirmed", [])), {}).get("offeringId")
    if not offering:
        raise SystemExit("Seeded search returned no confirmed offering. Check the local catalogue fixtures.")
    jobs = call("GET", "/api/v1/jobs", 200, "public vacancy list")
    vacancy = next(iter(jobs.get("vacancies", jobs.get("jobs", []))), {}).get("id")
    covered = {("GET", "/api/health"), ("POST", "/api/v1/search"), ("GET", "/api/v1/jobs")}
    public = {
        ("GET", "/api/v1/auth"): (200, "auth configuration", "", None, None),
        ("POST", "/api/v1/auth"): (422, "invalid auth request", "", {}, "validation_failed"),
        ("GET", "/api/v1/session"): (200, "guest session", "", None, None),
        ("GET", "/api/v1/areas"): (200, "area reference data", "", None, None),
        ("GET", "/api/v1/coverage"): (200, "published catalogue coverage", "", None, None),
        ("POST", "/api/v1/interpret"): (200, "deterministic request interpretation", "",
            {"requestId": str(uuid4()), "text": TEXT, "needsVersion": 1}, None),
        ("POST", "/api/v1/assistant"): (503, "configured assistant fallback", "",
            {"text": TEXT, "needsVersion": 1}, "assistant_not_connected"),
        ("POST", "/api/v1/compare"): (200, "compare a seeded offering", "",
            {"requestId": str(uuid4()), "offeringIds": [offering]}, None),
        ("GET", "/api/v1/offerings/{id}"): (200, "read a seeded offering", "", None, None),
        ("POST", "/api/v1/corrections"): (422, "invalid public correction", "", {}, "validation_failed"),
        ("GET", "/api/v1/referral-options"): (200, "read intake options", "?offering=" + offering, None, None),
        ("GET", "/api/v1/jobs/{id}"): (
            200 if vacancy else 404, "read vacancy" if vacancy else "missing vacancy", "", None, None),
    }
    admin = json.loads((ROOT / "admin.json").read_text(encoding="utf-8"))
    operations = list(user_operations()) + [(method.upper(), path) for path, ops in admin["paths"].items()
                                             for method in ops if method in METHODS]
    for method, template in operations:
        key = method, template
        if key in covered:
            continue
        path = re.sub(r"\{\w+\}", lambda _: {
            "/api/v1/offerings/{id}": offering,
            "/api/v1/jobs/{id}": vacancy or FIXTURE_ID,
        }.get(template, FIXTURE_ID), template)
        status, case, query, body, code = public.get(key, (401, "no session", "", None, "sign_in_required"))
        call(method, path + query, status, case, body, code)
    call("POST", "/api/v1/compare", 422, "empty comparison validation",
         {"requestId": str(uuid4()), "offeringIds": []}, "validation_failed")
    print(f"{len(operations)} documented operations, {sum(results)}/{len(results)} checks passed.")
    return 0 if all(results) else 1

if __name__ == "__main__":
    sys.exit(main())

