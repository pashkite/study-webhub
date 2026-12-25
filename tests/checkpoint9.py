"""Validate the December search-only subset without requiring private files."""

import csv, json
from pathlib import Path
from collections import Counter


def rows(file, sep="\t"):
    with Path(file).open() as f:
        return list(csv.DictReader(f, delimiter=sep))


stats = json.loads(Path("audit/release9.json").read_text())["results"]
status = rows("audit/status9.csv", ",")
index = {(r["language"], r["ID"]): r for r in status}
assert len(index) == len(status) == 47566
for l, totals in stats.items():
    group = [r for r in status if r["language"] == l]
    assert len(group) == totals["rows"]
    for field in status[0].keys() - {"language", "ID"}:
        assert sum(int(r[field]) for r in group) == totals[field]
jp = {
    (t, d, i): g
    for f in ["verified", "supplement"]
    for t, d, m, g, i in json.loads(Path("src/decks/" + f + ".txt").read_text())
    if not m
}
new = rows("public/rights/nikl-dec.tsv")
assert (
    len(new)
    == len({r["candidate"] for r in new})
    == len({r["term"] for r in new})
    == 111
)
assert Counter(r["language"] for r in new) == {"en": 39, "ja": 72}
for r in new:
    l = r["language"]
    check = index[l, r["candidate"]]
    assert check["current"] == check["both"] == "1" and check["prior"] == "0"
    assert (
        r["url"]
        == "https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo="
        + r["sense"].split(":")[0]
    )
    assert r["pos"] == "명사" and r["meaning"]
    if l == "ja":
        assert "noun (common)" in jp[r["term"], r["reading"], r["jmdict"]]
    else:
        assert not r["reading"] and not r["jmdict"]
print("Checkpoint 9 passed: 47566 IDs, 111 search senses")
