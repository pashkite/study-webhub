"""Narrow the CP11 hold list without distributing source text."""

from pathlib import Path
from checkpoint7 import load, sha, table, save
import csv

root = Path("../audit/nine")
assert (
    sha(root / "pool.tsv") == load(Path("audit/release10.json"))["inputs"]["pool.tsv"]
)


def read(p):
    return list(csv.DictReader(p.open(), delimiter="\t"))


prior = {
    r["term"]
    for file in ["nikl-dec", "nikl10", "hun10"]
    for r in read(Path("public/rights/" + file + ".tsv"))
}
held = {r["ID"]: r["sense"] for r in table(Path("audit/references11.csv"))}
jp = {
    (t, d, i): g
    for f in ["verified", "supplement"]
    for t, d, _, g, i in load(Path("src/decks/" + f + ".txt"))
}
reviewed = {
    "亜鉛": "zinc",
    "塩素": "chlorine",
    "海王星": "neptune",
    "菊": "chrysanthemum",
}
out = []
for r in read(root / "pool.tsv"):
    i, t = r["candidate"], r["term"]
    if (
        i not in held
        or t in prior
        or r["N"] != "1"
        or r["K"] != "1"
        or r["pos"] != "명사"
    ):
        continue
    assert held[i] == r["sense"]
    reason = "usage-review"
    if t in reviewed:
        g = jp[t, r["reading"], r["jmdict"]]
        assert reviewed[t] in g.lower() and "noun (common)" in g and "\n" not in g
        reason = "shortlist"
    out.append([i, r["language"], r["sense"], r["jmdict"], reason, "hold"])
assert len(out) == 122 and sum(r[-2] == "shortlist" for r in out) == 4
save(Path("audit/candidates13.csv"), "ID language sense jmdict review decision", out)
