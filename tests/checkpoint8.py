"""Public build checks and a synthetic candidate-only Hanja regression."""

import csv, gzip, json, sys, tempfile
from pathlib import Path

sys.path.insert(0, "scripts")
import checkpoint7 as pipeline


def read(path, sep="\t"):
    with Path(path).open() as f:
        return list(csv.DictReader(f, delimiter=sep))


rows = read("public/rights/nikl-ja.tsv")
report = read("audit/status8.csv", ",")
assert len(report) == len({r["ID"] for r in report}) == 23596
assert len(rows) == 13 and {r["candidate"] for r in rows} == {
    r["ID"] for r in report if r["판정"] == "선별"
}
old = {(r["term"], r["reading"]) for r in read("public/rights/sense-ja.tsv")}
jp = {
    (t, r, i)
    for f in ["verified", "supplement"]
    for t, r, _, _, i in json.loads(Path(f"src/decks/{f}.txt").read_text())
}
for r in rows:
    assert (r["term"], r["reading"]) not in old
    assert (r["term"], r["reading"], r["jmdict"]) in jp
    assert (
        r["url"]
        == "https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo="
        + r["sense"].split(":")[0]
    )
assert (
    "https://creativecommons.org/licenses/by-sa/2.0/kr/"
    in Path("public/rights/index.html").read_text()
)
item = dict(
    lang="한자",
    lang_code="unknown",
    pos="unknown",
    word="木",
    senses=[{"glosses": ["나무"]}],
)
assert pipeline.explicit_hanja(item)
for bad in [
    dict(lang="일본어"),
    dict(word="木木"),
    dict(lang_code="ja"),
    dict(pos="noun"),
    dict(word="A"),
]:
    assert not pipeline.explicit_hanja(item | bad)
with tempfile.TemporaryDirectory() as d:
    pipeline.work = Path(d)
    path = Path(d) / "fixture.gz"
    with gzip.open(path, "wt") as f:
        for row in [item, item | dict(lang="중국어"), item | dict(tags=["no-gloss"])]:
            print(json.dumps(row), file=f)
    pipeline.raw_audit(
        path, [{"5차 언어": "kanji", "5차 ID": "test", "5차 표제어": "木"}]
    )
    evidence = (Path(d) / "raw-evidence.jsonl").read_text().splitlines()
    assert len(evidence) == 1 and json.loads(evidence[0])[1] == "hanja-unreviewed"
    assert read(Path(d) / "raw-status.csv", ",")[0]["직접후보수"] == "0"
print("Checkpoint 8 source joins and candidate-only Hanja checks passed")
