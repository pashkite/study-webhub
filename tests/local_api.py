"""Only run inside the private fixture network via local_supabase.sh."""

import json, secrets, urllib.request, urllib.error

urllib.request.install_opener(
    urllib.request.build_opener(urllib.request.ProxyHandler({}))
)
api = "http://api:3000/user_study_states"


def call(url, method="GET", token=None, data=None, expected=(200, 201), merge=False):
    headers = {"Content-Type": "application/json", "Prefer": "return=representation"}
    if merge:
        headers["Prefer"] = "resolution=merge-duplicates,return=representation"
    if token:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(
        url,
        json.dumps(data).encode() if data is not None else None,
        headers,
        method=method,
    )
    try:
        response = urllib.request.urlopen(request, timeout=5)
    except urllib.error.HTTPError as ex:
        response = ex
    body = json.loads(response.read() or "null")
    assert response.status in expected, (
        method,
        url,
        response.status,
        body.get("message") if isinstance(body, dict) else "",
    )
    return body


def signup():
    credentials = {
        "email": secrets.token_hex(6) + "@example.org",
        "password": secrets.token_hex(16),
    }
    call("http://auth:9999/signup", "POST", data=credentials)
    res = call("http://auth:9999/token?grant_type=password", "POST", data=credentials)
    return res["user"]["id"], res["access_token"]


a, ta = signup()
b, tb = signup()
row = dict(user_id=a, data={"flashcards": [{"id": "fixture"}]}, schema_version=1)
stamp = call(api, "POST", ta, row)[0]["updated_at"]
assert (
    call(api + "?on_conflict=user_id", "POST", ta, row, (403,), merge=True)["code"]
    == "42501"
)
assert call(api, token=ta)[0]["updated_at"] == stamp
print("REST legacy upsert blocked, version intact")
call(api, expected=(401, 403))
assert call(api, token=tb) == []
call(api, "POST", tb, row, (403,))
assert call(api, "POST", ta, row, (409,))["code"] == "23505"
url = api + "?user_id=eq." + a + "&updated_at=eq." + urllib.parse.quote(stamp, safe="")
assert call(url, "PATCH", tb, row) == []
assert call(url, "PATCH", ta, row)[0]["updated_at"] != stamp
assert call(url, "PATCH", ta, row) == []
assert call(api + "?user_id=eq." + a, "DELETE", tb) == []
assert call(api, token=ta)[0]["data"] == row["data"]
print("GoTrue signup/login, JWT, REST, owner isolation and stale version passed")
