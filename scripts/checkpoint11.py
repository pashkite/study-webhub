"""Audit remaining source references without publishing candidate text."""

import csv, gzip, io, zipfile
from pathlib import Path
from collections import Counter
from checkpoint7 import load, sha, save, table

root = Path("../audit/nine")
for f, h in load(Path("audit/release9.json"))["inputs"].items():
    assert sha(root / f) == h
for f, h in load(Path("audit/release10.json"))["inputs"].items():
    assert sha(root / f) == h
remaining = {
    r["ID"]
    for r in table(Path("audit/status10.csv"))
    if r["pool520"] == "1" and r["result"] != "added"
}


def rows(path):
    with (root / path).open() as f:
        return list(csv.DictReader(f, delimiter="\t"))


links = {
    (r["candidate"], r["niklID"])
    for r in rows("links.tsv")
    if r["wikiID"] and r["wikiURL"].startswith("https://ko.wiktionary.org/wiki/")
}
with zipfile.ZipFile(root / "krdict-20261219-candidate-evidence.zip") as z:
    raw = gzip.decompress(z.read("krdict-en-ja-pairs.tsv.gz")).decode("utf-8-sig")
records = {
    (
        r["language"],
        r["surface"],
        r["reading"],
        r["entry_id"] + ":" + r["sense_id"],
        r["Korean"],
        r["Korean_POS"],
        r["source_URL"],
    )
    for r in csv.DictReader(io.StringIO(raw), delimiter="\t")
}
out = []
for r in rows("pool.tsv"):
    i = r["candidate"]
    if i not in remaining:
        continue
    assert (i, r["sense"]) in links
    assert (
        tuple(r[k] for k in "language term reading sense meaning pos url".split())
        in records
    )
    out.append([i, r["language"], r["sense"], int(r["reverse"] == "True"), "hold"])
assert len(out) == len(remaining) == 371
save(Path("audit/references11.csv"), "ID language sense reverseEvidence decision", out)
print(Counter((r[1], r[3]) for r in out))
