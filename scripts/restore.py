"""Checkpoint 5. Reconstruct only verified JP/EN fields from pinned upstream."""

import csv, hashlib, json, zipfile, gzip
from pathlib import Path
from collections import Counter, defaultdict

base = Path("../audit/private")
up = base / "up"
out = Path("audit")
release = Path("src/decks/verified.txt")
sources = json.loads((out / "progress.json").read_text())["input_sha256"]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load(name):
    path = Path("../words") / (name + ".json")
    assert sha(path) == sources[path.name]
    return json.loads(path.read_text())


def archive(path, digest):
    assert sha(path) == digest
    with zipfile.ZipFile(path) as z:
        return json.loads(z.read(z.namelist()[0]))


def write(name, header, rows):
    with (out / name).open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)


def applies(values, key):
    return "*" in values or key in values


def kana(s):
    return "".join(chr(ord(c) - 96) if "ァ" <= c <= "ヶ" else c for c in s)


jm = archive(
    base / "j.zip", "74edd55f6802bdec2d32c54b780746399fcfbac75881cb7f9c24725b79c5cca0"
)
kanji = archive(
    up / "k.zip", "5017ea93c0f911ad5b7b4b143d3415973aad5b87eb3af09700a78d43197e2c9c"
)
words = {w["id"]: w for w in jm["words"]}
chars = {w["literal"]: w for w in kanji["characters"]}
data, evidence = [], []
projection = {}
stats = {}


def pair(w, t, r):
    spelling = next((j for j in w["kanji"] if j["text"] == t), None)
    reading = next(
        (
            k
            for k in w["kana"]
            if k["text"] == r
            and ((spelling and applies(k["appliesToKanji"], t)) or t == r)
        ),
        None,
    )
    if not reading:
        return None
    senses = [
        s
        for s in w["sense"]
        if applies(s["appliesToKanji"], t) and applies(s["appliesToKana"], r)
    ]
    return spelling, reading, senses


# Resolve other sources only by unique exact spelling and reading, without
# transferring any level, example, translation or gloss from those files.
pairs = defaultdict(set)
for w in words.values():
    for k in w["kana"]:
        for t in [k["text"]] + [
            a["text"] for a in w["kanji"] if applies(k["appliesToKanji"], a["text"])
        ]:
            pairs[t, k["text"]].add(w["id"])
extra = []
rejected = []
for name in ["ja_practical", "ja_n1", "ja_n2", "ja_n3", "ja_n4", "ja_n5"]:
    for x in load(name):
        ids = pairs[x["term"], x["reading"]]
        if len(ids) == 1:
            extra.append(dict(x, jmdictId=next(iter(ids))))
        else:
            rejected.append(
                [
                    x["id"],
                    "",
                    "복수 ID" if ids else "쌍 미확인",
                    "보류",
                    "미검수",
                    "미검수",
                ]
            )

for x in load("ja_dictionary_ext") + extra:
    w = words[x["jmdictId"]]
    result = pair(w, x["term"], x["reading"])
    reading_status = "일치"
    if not result:
        options = [k["text"] for k in w["kana"] if pair(w, x["term"], k["text"])]
        same = [v for v in options if kana(v) == kana(x["reading"])]
        candidates = same or options
        if w["id"] == "1426830" and set(options) == {"ちゅうハイ", "チュウハイ"}:
            # The latter spelling is marked sk (search only).
            candidates = ["ちゅうハイ"]
        if len(candidates) == 1:
            result = pair(w, x["term"], candidates[0])
            reading_status = "가나 교체" if same else "원본 읽기 교체"
        else:
            reading_status = "미검수"
    reason = "표기·읽기 미확인"
    if result:
        spelling, reading, senses = result
        term = (spelling or reading)["text"]
        glossary = []
        expanded = []
        for s in senses:
            gloss = [g["text"] for g in s["gloss"] if g["lang"] == "eng"]
            if not gloss:
                continue
            glossary.extend(gloss)
            tags = (
                (spelling or {}).get("tags", [])
                + reading["tags"]
                + s["partOfSpeech"]
                + s["misc"]
                + s["field"]
                + s["dialect"]
            )
            labels = ", ".join(dict.fromkeys(jm["tags"].get(k, k) for k in tags))
            expanded.append(("[" + labels + "] " if labels else "") + "; ".join(gloss))
        reason = "적용 뜻 없음"
        if "sK" in (spelling or {}).get("tags", []) or "sk" in reading["tags"]:
            reason = "검색 전용 표기"
        elif expanded:
            # Do not split glosses on punctuation inside upstream definitions.
            exact = any(
                x.get("meaningEn") == "; ".join(glossary[:n])
                for n in range(1, len(glossary) + 1)
            )
            reason = "영문 순서·내용 일치" if exact else "영문 원본 교체"
            if not x["id"].startswith("ja-dict-"):
                reason = "영문 원본 재구성"
            data.append([term, reading["text"], "", "\n".join(expanded), w["id"]])
            projection[x["id"]] = data[-1]
    evidence.append(
        [
            x["id"],
            w["id"],
            reason,
            "CC BY-SA 4.0" if reason.startswith("영문") else "보류",
            "미검수",
            reading_status,
        ]
    )
stats["original_16780"] = dict(
    Counter(r[2] for r in evidence[:16814] if r[5] == "일치")
)
stats["extended"] = dict(Counter(r[2] for r in evidence[:16814]))
evidence.extend(rejected)
stats["readings"] = dict(Counter(r[5] for r in evidence))
stats["JMdict"] = dict(Counter(r[2] for r in evidence))
write(
    "jm-fields.csv",
    ["ID", "JMdict ID", "대조 결과", "일영 배포", "한국어", "읽기"],
    evidence,
)
stats["jm_released"] = len(data)
stats["next"] = {
    reason: next(r[0] for r in evidence if r[2] == reason)
    for reason in sorted(set(r[2] for r in evidence if r[3] == "보류"))
}
assert len(evidence) == 23596
# No readings or meanings from the old local kanji patch enter this projection.
rows = []
for x in load("ja_kanji_dict"):
    c = chars.get(x["char"])
    groups = ((c or {}).get("readingMeaning") or {}).get("groups", [])
    state = "문자·그룹 확인 필요" if c else "영문판 미등재"
    read = stroke = False
    if len(groups) == 1 and int(x["unicode"], 16) == ord(c["literal"]):
        sounds = [
            k["value"]
            for k in groups[0]["readings"]
            if k["type"] in ("ja_on", "ja_kun")
        ]
        meanings = [g["value"] for g in groups[0]["meanings"] if g["lang"] == "en"]
        strokes = c["misc"]["strokeCounts"][0]
        read = set(map(kana, sounds)) == set(map(kana, x["onyomi"] + x["kunyomi"]))
        stroke = strokes == x["strokeCount"]
        state = "일본어 읽기 또는 영어 뜻 없음"
        if sounds and meanings:
            state = "원본 재구성"
            data.append(
                [
                    c["literal"],
                    " · ".join(sounds),
                    "",
                    "; ".join(meanings),
                    str(strokes) + "획",
                ]
            )
            projection[x["unicode"]] = data[-1]
    rows.append(
        [
            x["unicode"],
            read,
            stroke,
            state,
            "CC BY-SA 4.0" if state == "원본 재구성" else "보류",
            "미검수",
        ]
    )
write(
    "kanji-fields.csv",
    ["ID", "원본 읽기 집합 일치", "원본 획수 일치", "결과", "일영 배포", "한국어"],
    rows,
)
stats["KANJIDIC2"] = dict(Counter(r[3] for r in rows))
stats["kanji_matches"] = [sum(r[i] for r in rows) for i in (1, 2)]
assert len(data) == len({(r[0], r[1], r[4]) for r in data})
assert all(r[0] and r[1] and not r[2] and r[3] for r in data)
release.write_text(
    "[\n"
    + ",\n".join(
        json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in data
    )
    + "\n]\n"
)
stats["sha256"] = sha(release)
stats["released"] = len(data)
stats["held"] = 47566 - len(data)
stats["new_cards_held"] = 1582
stats["references"] = {
    p.name: sha(p)
    for p in sorted(up.iterdir())
    if p.name.startswith(("ipa-dict-", "kengdic-"))
}
assert (
    stats["references"]["ipa-dict-en_US.txt"]
    == "2af6f154a5c363275f052d1f85acedef38ed185ca9745aa4314be77f6b70de67"
)
assert (
    stats["references"]["kengdic-kengdic.tsv"]
    == "d23236d5676f506514721e605534647ba4735a85bbb76b9e12d1ec067b8cfdb4"
)
ipa = {}
for line in (up / "ipa-dict-en_US.txt").read_text().splitlines():
    term, sounds = line.split("\t")
    ipa[term] = sounds.split(", ")
ko = defaultdict(set)
with (up / "kengdic-kengdic.tsv").open() as f:
    for x in csv.DictReader(f, delimiter="\t", quoting=csv.QUOTE_NONE):
        ko[x["gloss"]].add(x["surface"])


def english(term, reading, meaning):
    return bool(reading and reading in ipa.get(term.lower(), [])), bool(
        meaning and meaning in ko.get(term.lower(), set())
    )


rows = []
for file in sorted(k[:-5] for k in sources if k.startswith("en_")):
    for x in load(file):
        ipa_part = (x.get("pronunciation") or "").split(" (")[0]
        rows.append(
            [x["id"], *english(x["term"], ipa_part, x.get("meaningKo")), "미검수"]
        )
assert len(rows) == 21276
stats["en_extension_matches"] = [
    sum(r[i] for r in rows if r[0].startswith("en-dict-")) for i in (1, 2)
]
write("en-fields.csv", ["ID", "IPA 미국 일치", "KEngDic 전체 쌍 일치", "배포"], rows)
stats["en_matches"] = [sum(r[i] for r in rows) for i in (1, 2)]
stats["next"]["IPA 차이"] = next(r[0] for r in rows if not r[1])
stats["next"]["영어 확장"] = next(r[0] for r in rows if r[0].startswith("en-dict-"))
stats["next"]["한자"] = "08772"
stats["en_both"] = sum(r[1] and r[2] for r in rows)
jp = defaultdict(list)
for w in words.values():
    for k in w["kanji"] + w["kana"]:
        jp[k["text"]].append(w)
fronts = {(r[0], r[1]) for r in data}
rows = []
for p in sorted(Path("src/decks/data").glob("*.txt")):
    for i, line in enumerate(p.read_text().splitlines(), 1):
        if not line.strip():
            continue
        t, r, m, *_ = line.split("|")
        if p.name.startswith("ja"):
            check = any(pair(w, t, r) for w in jp[t])
            meaning = "미검수"
        else:
            check, meaning = english(t, r, m)
        rows.append([p.name, i, sha(p), check, meaning, (t, r) in fronts, "미검수"])
assert len(rows) == 400
write(
    "legacy.csv",
    [
        "기존 파일",
        "행",
        "SHA256",
        "읽기 또는 IPA 일치",
        "뜻 쌍 일치",
        "신규 표기·읽기 중복",
        "출처·허가",
    ],
    rows,
)
stats["legacy"] = {
    "rows": len(rows),
    "reading_matches": sum(r[3] for r in rows),
    "overlap": sum(r[5] for r in rows),
}
# Retain the original status separately from the upstream-only projection.
decisions = {}
for file, key in [
    ("jm-fields", "대조 결과"),
    ("kanji-fields", "결과"),
    ("en-fields", "배포"),
]:
    with (out / (file + ".csv")).open(encoding="utf-8-sig") as f:
        for rec in csv.DictReader(f):
            decisions[rec["ID"]] = (rec[key], rec.get("일영 배포", "보류"))
assert len(decisions) == 47566
assert set(projection) == {k for k, v in decisions.items() if v[1] == "CC BY-SA 4.0"}
assert (
    sha(out / "checkpoint.csv.gz")
    == json.loads((out / "progress.json").read_text())["checkpoint_sha256"]
)
summary = defaultdict(Counter)
with gzip.open(out / "checkpoint.csv.gz", "rt", encoding="utf-8-sig") as f:
    checkpoints = list(csv.DictReader(f))
for rec in checkpoints:
    reason, permission = decisions[rec["ID"]]
    summary[rec["파일"]][permission] += 1
    summary[rec["파일"]]["카드 보류"] += int(rec["앱일괄카드"] == "True")
assert sum(s["CC BY-SA 4.0"] for s in summary.values()) == len(data)
assert sum(s["카드 보류"] for s in summary.values()) == 1582
write(
    "release-files.csv",
    ["파일", "신규 일영 검색", "검색 보류", "카드 보류", "한국어"],
    [
        [name, s["CC BY-SA 4.0"], s["보류"], s["카드 보류"], "미검수"]
        for name, s in sorted(summary.items())
    ],
)
for kind in ["lookup", "cards"]:
    with (base.parent / (kind + ".csv")).open(encoding="utf-8-sig") as f:
        records = list(csv.reader(f))
    with (base.parent / (kind + "-5.csv")).open(
        "w", encoding="utf-8-sig", newline=""
    ) as f:
        writer = csv.writer(f)
        assert len(records) == (47567 if kind == "lookup" else 1583)
        writer.writerow(
            [s.replace("앱", "격리본") for s in records[0][:-1]]
            + [
                "원본 전체",
                "5차 대조",
                "일영 검색 필드",
                "신규 카드",
                "빌드 표기",
                "빌드 읽기",
                "빌드 영어 뜻",
                "JMdict ID 또는 획수",
            ]
        )
        for row in records[1:]:
            t, r, _, g, ref = projection.get(row[1], [""] * 5)
            fields = [t, r, g, ref]
            writer.writerow(
                row
                + list(decisions[row[1]])
                + ["보류" if row[3] == "True" else "해당없음"]
                + ["'" + s if s.startswith(("=", "+", "-", "@")) else s for s in fields]
            )
(out / "release.json").write_text(
    json.dumps(stats, ensure_ascii=False, indent=2) + "\n"
)
print(stats)
