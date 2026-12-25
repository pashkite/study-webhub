"""Offline consistency and scope checks for the reviewed release."""

import csv, json
from collections import Counter
from pathlib import Path


def rows(file):
    p = Path(file)
    with p.open() as f:
        return list(csv.DictReader(f, delimiter="\t" if p.suffix == ".tsv" else ","))


def rights(name):
    return rows(f"public/rights/{name}.tsv")


words = {r["ID"]: r for r in rows("audit/status10.csv")}
assert len(words) == 4486 and sum(int(r["pool520"]) for r in words.values()) == 520
report = json.loads(Path("audit/release10.json").read_text())
assert Counter(r["relation"] for r in words.values()) == report["relation"]
assert (
    Counter(r["result"] for r in words.values() if r["pool520"] == "1")
    == report["pool"]
)
senses = rows("audit/senses10.csv")
assert len(senses) == len({(r["ID"], r["niklID"]) for r in senses}) == 6292
for field, selected in [
    ("pairedSenses", senses),
    ("currentSenses", [r for r in senses if r["current"] == "1"]),
]:
    totals = Counter(r["ID"] for r in selected)
    assert all(int(r[field]) == totals[i] for i, r in words.items())
for file, status, count in [("nikl10", "added", 149), ("nikl-dec", "cp9", 111)]:
    data = rights(file)
    assert len(data) == len({r["candidate"] for r in data}) == count
    assert {(r["candidate"], r["sense"]) for r in data} == {
        (r["ID"], r["niklID"])
        for r in senses
        if r["decision"] == status and r["current"] == "1"
    }
    assert all(
        words[r["candidate"]]["result"] == status
        and r["url"]
        == "https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo="
        + r["sense"].split(":")[0]
        for r in data
    )
jp = {
    (t, d, i): g
    for f in ["verified", "supplement"]
    for t, d, m, g, i in json.loads(Path("src/decks/" + f + ".txt").read_text())
    if not m
}
old = {
    r["term"]
    for f in ["sense-en", "sense-ja", "kengdic", "nikl-ja", "nikl-dec"]
    for r in rights(f)
}
assert len({r["term"] for r in rights("nikl10")}) == 149
for r in rights("nikl10"):
    assert r["term"] not in old and r["pos"] == "명사"
    if r["language"] == "ja":
        assert "noun (common)" in jp[r["term"], r["reading"], r["jmdict"]]
h = rows("audit/hanja10.csv")
assert len(h) == len({r["ID"] for r in h}) == 984
assert {
    r["code"]
    for r in h
    if r["result"] == "added" and r["soundMatches"] == r["meaningBridge"] == "1"
} == {"U+%04X" % ord(r["term"]) for r in rights("hun10")}
sounds = {r["term"]: r["gloss"] for r in rights("sense-kanji")}
assert len(rights("hun10")) == 47 and all(
    sounds[r["term"]] == r["sound"] for r in rights("hun10")
)
for file, col, count in [("legacy7", "출처권리", 400), ("cards7", "카드권리", 1582)]:
    assert Counter(r[col] for r in rows("audit/" + file + ".csv")) == {"미검수": count}
print(
    "Checkpoint 10: sense joins, duplicate exclusion, Korean readings and card holds passed"
)
