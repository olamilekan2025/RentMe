import json, urllib.request, urllib.error, concurrent.futures

BASE = "http://localhost:5000/api/v1"
REAL = "6af7395479423a3c6342a266"
SAMPLE = "6af09db62cb103b416fe6d08"

def load(name):
    return json.load(open(f".test-tmp/{name}.json"))["data"]

tokA = load("regA")["accessToken"]
tokB = load("regB")["accessToken"]

def req(method, path, token=None, body=None):
    r = urllib.request.Request(
        BASE + path,
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Content-Type": "application/json",
                 **({"Authorization": f"Bearer {token}"} if token else {})},
    )
    try:
        with urllib.request.urlopen(r) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read())
        except Exception:
            return e.code, {}

results = []
def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS" if cond else "FAIL"), name, "-", detail)

# 1. Submit application (user A, real property)
s, d = req("POST", f"/applications/{REAL}", tokA, {"message": "I would like to rent this property."})
check("submit application", s == 201, f"HTTP {s}")
app = d.get("data", {}).get("application", {})
appId = app.get("_id") or app.get("id")
ref = app.get("reference", "")
check("reference format", ref.startswith("APP-") and len(ref) == 12, ref)
check("initial status PENDING", app.get("status") == "PENDING", str(app.get("status")))
check("property populated", bool((app.get("property") or {}).get("title")), str((app.get("property") or {}).get("title")))
check("owner populated", bool((app.get("owner") or {}).get("fullName")), str((app.get("owner") or {}).get("fullName")))

# 2. List mine
s, d = req("GET", "/applications/mine", tokA)
mine = d.get("data", {}).get("applications", [])
check("list mine contains app", any((a.get("_id") or a.get("id")) == appId for a in mine), f"{len(mine)} apps")

# 3. Duplicate active application -> 409
s, d = req("POST", f"/applications/{REAL}", tokA, {})
check("duplicate rejected 409", s == 409, f"HTTP {s}: {d.get('message')}")

# 4. Concurrent duplicate submissions (user B, fresh applicant)
def submit():
    return req("POST", f"/applications/{REAL}", tokB, {})
with concurrent.futures.ThreadPoolExecutor(2) as ex:
    codes = [r[0] for r in ex.map(lambda _: submit(), range(2))]
check("concurrent dup -> one 201 one 409", sorted(codes) == [201, 409], str(codes))
# clean up B's application
s, d = req("GET", "/applications/mine", tokB)
bapps = d.get("data", {}).get("applications", [])
for b in bapps:
    if b.get("status") in ("PENDING", "UNDER_REVIEW"):
        req("PATCH", f"/applications/{b.get('_id') or b.get('id')}/withdraw", tokB)

# 5. Cross-user access denied (user B reads A's application)
s, d = req("GET", f"/applications/{appId}", tokB)
check("cross-user GET denied", s == 404, f"HTTP {s}")
s, d = req("PATCH", f"/applications/{appId}/withdraw", tokB)
check("cross-user withdraw denied", s == 404, f"HTTP {s}")

# 6. USER cannot modify decision fields (no such route)
s, d = req("PATCH", f"/applications/{appId}", tokA, {"status": "APPROVED", "responseNote": "self-approved"})
check("no user decision endpoint", s == 404, f"HTTP {s}")
s, d = req("GET", f"/applications/{appId}", tokA)
app2 = d.get("data", {}).get("application", {})
check("status unchanged after PATCH attempt", app2.get("status") == "PENDING", str(app2.get("status")))
check("no responseNote injected", not app2.get("responseNote"), str(app2.get("responseNote")))

# 7. Withdraw
s, d = req("PATCH", f"/applications/{appId}/withdraw", tokA)
check("withdraw succeeds", s == 200, f"HTTP {s}")
check("status WITHDRAWN", d.get("data", {}).get("application", {}).get("status") == "WITHDRAWN",
      str(d.get("data", {}).get("application", {}).get("status")))

# 8. Withdrawn app no longer blocks new application
s, d = req("POST", f"/applications/{REAL}", tokA, {"message": "Second attempt after withdrawal."})
check("re-apply after withdraw", s == 201, f"HTTP {s}: {d.get('message')}")
app2id = (d.get("data", {}).get("application") or {}).get("_id")

# 9. Unauthenticated access denied
s, d = req("GET", "/applications/mine")
check("unauthenticated denied", s == 401, f"HTTP {s}")

print("\n--- mongo checks done separately ---")
print("APP_ID:", appId)
print("APP2_ID:", app2id)
