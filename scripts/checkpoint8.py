"""Offline Japanese batch from pinned public snapshots, keyed by checkpoint 7 ID."""

import csv, json, re, sqlite3, hashlib
from collections import Counter
from pathlib import Path

root = Path("../audit/seven")
out = Path("audit")
public = Path("public/rights")


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


refs = json.loads((out / "references7.json").read_text())
for f in ("ko.sqlite", "jlpt.json"):
    assert digest(root / f) == refs[f]["sha256"]
source = root.parent / "lookup-7.csv"
assert (
    digest(source) == "ffdd6f3188806d280d92c7c5980727e6ccecfa9147bb109e1fa0b6426e7c8a99"
)
db = sqlite3.connect(
    "file:" + str(root / "ko.sqlite") + "?mode=ro&immutable=1", uri=True
)
db.execute("pragma trusted_schema=off")
meta = dict(
    db.execute("select key,value from metadata where key like 'source.krdict.%'")
)
assert meta["source.krdict.date"] == "2026-09-19"
nikl = {
    (t, r): (m, i, url)
    for t, r, m, i, url in db.execute(
        "select written,reading,meaning,source_id,source_url from meanings where source='krdict' and license='CC BY-SA 2.0 KR'"
    )
}
wiki = json.loads((root / "jlpt.json").read_text())["words"]
built = {
    (t, r): (g, ref)
    for f in ["verified", "supplement"]
    for t, r, _, g, ref in json.loads(Path("src/decks/" + f + ".txt").read_text())
    if not ref.endswith("획")
}
stats = Counter()
rows = []
report = []
with source.open(encoding="utf-8-sig") as fp:
    for x in csv.DictReader(fp):
        if x["5차 언어"] != "ja":
            continue
        t = x["5차 표제어"]
        r = x["5차 빌드 읽기"] or x["5차 격리본읽기"]
        ident = x["5차 ID"]
        item = nikl.get((t, r))
        reason = "표기·읽기 대응 없음"
        key = ""
        if item:
            stats["matched"] += 1
            m, key, url = item
            english, jid = built.get((t, r), ("", ""))
            w = wiki.get(t)
            reason = "복수 뜻 또는 원문 불명"
            if (
                re.fullmatch(r"[0-9]+:[0-9]+", key)
                and re.fullmatch("[가-힣]{2,9}", m)
                and url
                == "https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo="
                + key.split(":")[0]
            ):
                stats["single"] += 1
                reason = "위키 단일 뜻·읽기 미일치"
                if w and w[0] == r and w[2] == m:
                    stats["same_wiki"] += 1
                    reason = "기존 뜻 미일치"
                    if x["5차 격리본뜻"] == m:
                        stats["same_existing"] += 1
                        reason = "다의·용법·기존 수록"
                        if (
                            jid
                            and "\n" not in english
                            and not x["한국어 보충"]
                            and not re.search(
                                "obsolete|archaic|slang|offensive|rarely used|vulgar|derogatory",
                                english,
                            )
                        ):
                            rows.append([t, r, m, key, url, ident, jid])
                            reason = "선별"
        report.append([ident, reason, key])
assert len(report) == 23596 and len({r[0] for r in report}) == 23596


def save(p, header, items, sep):
    with p.open("w", newline="", encoding="utf8") as fp:
        writer = csv.writer(fp, delimiter=sep, lineterminator="\n")
        writer.writerow(header.split())
        writer.writerows(items)


save(out / "status8.csv", "ID 판정 국립국어원ID", report, ",")
save(
    public / "nikl-ja.tsv",
    "term reading meaning sense url candidate jmdict",
    rows,
    "\t",
)
summary = dict(
    snapshot=meta,
    counts=stats,
    reasons=Counter(x[1] for x in report),
    next_id=next(x[0] for x in report if x[1] == "기존 뜻 미일치"),
    release={f: digest(public / f) for f in ["nikl-ja.tsv", "index.html"]},
)
(out / "release8.json").write_text(
    json.dumps(summary, ensure_ascii=False, indent=2) + "\n"
)
print(stats, len(rows))
