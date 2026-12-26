"""Run from repository root with pinned local attachments only."""

import csv, gzip, io, json, re, zipfile
from collections import defaultdict, Counter
from pathlib import Path
from checkpoint7 import (
    extract,
    explicit_hanja,
    POS,
    save,
    sha,
    page,
    rights,
    table,
    load,
)

root = Path("../audit/nine")
pins = {
    "krdict-20261219-candidate-evidence.zip": "fe25137f4c7b0c142b5ea339d8f7a38550ada998d498a323277a25f08073872e",
    "kowiktionary-20261201.jsonl.gz": "2250c1e2da72eb9af7b9225fc2661a0312016ec6186918bf7bf956a2e7b6ca88",
    "dot-kaikki-candidate-evidence.zip": "5f3a4e4efa1fc25a6fbc51380aa763202fe4cb89832c8852979be10449050a61",
    "../lookup-7.csv": "ffdd6f3188806d280d92c7c5980727e6ccecfa9147bb109e1fa0b6426e7c8a99",
}
for p, h in pins.items():
    assert sha(root / p) == h
n, k, rev = [defaultdict(set) for _ in range(3)]
han = set()


def readzip(name, member):
    data = zipfile.ZipFile(root / name).read(member)
    if member.endswith(".gz"):
        data = gzip.decompress(data)
    return csv.DictReader(io.StringIO(data.decode("utf-8-sig")), delimiter="\t")


a, b, c, _ = pins
for r in readzip(a, "krdict-en-ja-pairs.tsv.gz"):
    n[r["language"], r["surface"]].add(
        (
            r["Korean"],
            r["Korean_POS"],
            r["reading"],
            r["entry_id"] + ":" + r["sense_id"],
            r["source_URL"],
        )
    )


def key(l, t):
    return l, t.lower() if l == "en" else t


dot = {
    key(r["language"], r["term"])
    for r in readzip(c, "dot-kaikki-original-comparison.tsv")
    if r["source_present"] == "True"
}
for line in gzip.open(root / b):
    e = json.loads(line)
    l, w = e.get("lang_code"), e.get("word", "")
    if explicit_hanja(e):
        han.add(w)
    if l == "ko" and re.fullmatch("[가-힣]+", w):
        for tr in e.get("translations", []):
            if tr.get("lang_code") in ("en", "ja"):
                rev[tr["lang_code"], tr.get("word")].add(w)
    if l in ("en", "ja"):
        for t, p, g, i in extract(e):
            if p in POS:
                k[l, t].add((g, POS[p], i))
old = set()
for name in ["sense-en", "sense-ja", "kengdic", "nikl-ja"]:
    for r in csv.DictReader((rights / (name + ".tsv")).open(), delimiter="\t"):
        old.add(("en" if name in ("sense-en", "kengdic") else "ja", r["term"]))
jp = {
    (t, r): ref
    for f in ["verified", "supplement"]
    for t, r, m, g, ref in load(Path("src/decks/" + f + ".txt"))
    if not ref.endswith("획")
}
status = []
evidence = []
pool = []
counts = defaultdict(Counter)
for r in table(root / "../lookup-7.csv"):
    l, t = key(r["5차 언어"], r["5차 표제어"])
    id = r["5차 ID"]
    rd = (r["5차 빌드 읽기"] or r["5차 격리본읽기"]) if l == "ja" else ""
    ref = jp.get((t, rd), "")
    x = l, t
    matches = n[x]
    direct = k[x]
    gloss = {s.strip() for s in re.split("[;,/]", r["5차 격리본뜻"])}
    common = [
        (g, p, i, u, j)
        for g, p, d, i, u in sorted(matches)
        if d == rd
        for h, q, j in sorted(direct)
        if (g, p) == (h, q)
    ]
    same = [v for v in common if v[0] in gloss]
    for g, p, i, u, j in common:
        evidence.append([id, j, page(t), i, u])
    flags = dict(
        dot=x in dot,
        nikl=bool(matches),
        direct=bool(direct),
        reverse=bool(rev[x]),
        hanja=l == "kanji" and t in han,
        both=bool(common),
        current=bool(same),
        prior=x in old,
    )
    if len(same) == 1 and x not in old and (l == "en" or ref):
        g, p, i, u, j = same[0]
        pool.append(
            [
                l,
                t,
                rd,
                g,
                i,
                u,
                id,
                ref,
                p,
                len(matches),
                len(direct),
                g in rev[x],
                r["5차 영어풀이"][:65],
            ]
        )
    counts[l].update(flags)
    counts[l]["rows"] += 1
    status.append([l, id, *map(int, flags.values())])
assert len(status) == 47566
save(
    root / "pool.tsv",
    "language term reading meaning sense url candidate jmdict pos N K reverse english",
    pool,
)
save(root / "links.tsv", "candidate wikiID wikiURL niklID niklURL", evidence)
print(counts, len(pool))
save(Path("audit/status9.csv"), "language ID " + " ".join(flags), status)
# Reviewed noun senses only. A single extracted match does not imply monosemy.
selected = set(
    """economist psychologist strategist ion terrorist nylon embassy geology trout acidification airship ashtray bile cellulose choreographer cleric competitiveness contraception dandruff deceleration defeatism doorbell electrode estuary euthanasia filtration floodgate gallon hacksaw heterosexuality internationalization lotion marketability midwinter muffin mussel oblivion profitability pronunciation
日帰り 観光地 進捗 写真 雨 鉛筆 お茶 牛乳 辞書 豚肉 文化 地震 気温 発音 予習 踊り 産業 卒業 結果 酸素 借金 需要 頭痛 握手 居間 延期 演技 外交 記入 記念 警告 煙 酒 魅力 学歴 相続 速度 地球 泥 膝 文明 変更 限界 改善 削減 批判 水素 税関 赤道 体操 家屋 金魚 撮影 実習 電力 内科 面積 幼稚園 手帳 結核 賠償 嘘つき 火星 区間 診療 炭素 助動詞 福祉 放射能 保険 溶液 秘書""".split()
)
release = []
for row in pool:
    l, t, d, g, i, u, id, ref, p, num, nd, *_ = row
    if t not in selected:
        continue
    assert num == nd == 1 and p == "명사"
    assert (
        u
        == "https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo="
        + i.split(":")[0]
    )
    release.append(row[:9])
    counts[l]["added"] += 1
assert len(release) == len(selected)
save(
    rights / "nikl-dec.tsv",
    "language term reading meaning sense url candidate jmdict pos",
    release,
)
report = dict(
    inputs=pins,
    results=counts,
    release={file: sha(rights / file) for file in ["index.html", "nikl-dec.tsv"]},
)
Path("audit/release9.json").write_text(json.dumps(report, indent=2) + "\n")
