"""Run from repository root with the private checkpoint 5 inputs. Requires Python 3.11+."""

from pathlib import Path
import csv, hashlib, json, re, urllib.request, zipfile
from collections import defaultdict, Counter

work = Path("../audit/six")
work.mkdir(exist_ok=True, parents=True)
up = Path("../audit/private/up")
out = Path("audit")
rights = Path("public/rights")


def read(p):
    return json.loads(p.read_text())


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def records(p, sep=","):
    with p.open(encoding="utf-8-sig", newline="") as f:
        return list(
            csv.DictReader(
                f,
                delimiter=sep,
                quoting=csv.QUOTE_NONE if sep == "\t" else csv.QUOTE_MINIMAL,
            )
        )


def save(p, columns, rows):
    with p.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(
            f, delimiter="\t" if p.suffix == ".tsv" else ",", lineterminator="\n"
        )
        w.writerow(columns.split())
        w.writerows(rows)


def table(p):
    return [line.split("\t") for line in p.read_text().splitlines()]


for name, ref in read(out / "references6.json").items():
    path = work / name
    if not path.exists():
        path.write_bytes(urllib.request.urlopen(ref["url"]).read())
    assert digest(path) == ref["sha256"]
assert (
    digest(Path("../audit/cards-5.csv"))
    == "b6cd3cd268d9cde5419bdac0f10315a9f1275b784b3dd5b3d1392a02f685acbf"
)
assert (
    digest(Path("../audit/lookup-5.csv"))
    == "6218c29f2ee593f1ca68865bcbd568f9a87538f7aee025a3a29985474966caf1"
)
assert (
    digest(up / "k.zip")
    == "5017ea93c0f911ad5b7b4b143d3415973aad5b87eb3af09700a78d43197e2c9c"
)
prev = read(out / "release.json")
for name, sha in prev["references"].items():
    assert digest(up / name) == sha
for name, sha in read(out / "progress.json")["input_sha256"].items():
    assert digest(Path("../words") / name) == sha
assert digest(Path("src/decks/verified.txt")) == prev["sha256"]
stats = {}
raw = {}
for f in Path("../words").glob("en_*.json"):
    for x in read(f):
        raw[x["id"]] = x
assert len(raw) == 21276
first = {
    r["ID"]
    for r in records(out / "en-fields.csv")
    if r["IPA 미국 일치"] == r["KEngDic 전체 쌍 일치"] == "True"
}
assert len(first) == 5502
kdata = records(up / "kengdic-kengdic.tsv", "\t")
byid = {r["id"]: r for r in kdata}


def lemma(r):
    return re.sub(r"^(an?|the) ", "", r["gloss"].lower().strip())


kmap = defaultdict(list)
for r in kdata:
    kmap[lemma(r)].append(r)
ipa = dict(table(up / "ipa-dict-en_US.txt"))
phones = dict(
    zip(
        "AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH".split(),
        "ɑ æ ə ɔ aʊ aɪ b tʃ d ð ɛ ɝ eɪ f ɡ h ɪ i dʒ k ɫ m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z ʒ".split(),
        strict=True,
    )
)
cmu = defaultdict(set)
for line in (work / "cmudict-cmudict.dict").read_text().splitlines():
    term, *parts = line.split("#")[0].split()
    cmu[term.split("(")[0]].add("".join(phones[p.rstrip("012")] for p in parts))


def checked_ipa(term):
    return [
        s
        for s in ipa.get(term, "").split(", ")
        if s and re.sub(r"[/ˈˌ]", "", s) in cmu.get(term, set())
    ]


with zipfile.ZipFile(work / "nltk_data-wordnet.zip") as z:
    synsets = {
        l[:8]: l
        for l in z.read("wordnet/data.noun").decode().splitlines()
        if not l.startswith(" ")
    }
nouns = defaultdict(set)
for key, line in synsets.items():
    a = line.split()
    for i in range(int(a[3], 16)):
        nouns[a[4 + 2 * i]].add(key)
# The curated file, not the existence of a translation, determines the sense.
translations = []
reviewed = set()
byterm = {r["term"].lower(): ident for ident, r in raw.items()}
for term, kid, wn in table(out / "nouns.tsv"):
    k = byid[kid]
    assert wn in nouns[term] and term == lemma(k) and term in byterm
    if not checked_ipa(term):
        print("IPA hold", term)
        continue
    translations.append([term, k["surface"], kid, wn])
    reviewed.add(term)
save(rights / "kengdic.tsv", "term korean kengdic_id wordnet_noun", translations)
save(
    rights / "ipa.tsv",
    "term us_ipa",
    [[t, checked_ipa(t)[0]] for t in sorted(reviewed)],
)
rows = []
for ident, x in sorted(raw.items(), key=lambda v: (v[0] not in first, v[0])):
    t = x["term"].lower()
    reason = (
        "선별 명사"
        if t in reviewed
        else "IPA 확인 필요"
        if not checked_ipa(t)
        else "한영 근거 없음"
        if not kmap[t]
        else "의미 미검수"
    )
    rows.append(
        [
            ident,
            ident in first,
            len(kmap[t]),
            len(nouns[t]),
            len(checked_ipa(t)),
            reason,
        ]
    )
save(
    out / "english6.csv",
    "ID 우선대조 KEngDic후보 WordNet명사수 CMU음소일치수 판정",
    rows,
)
stats["english"] = dict(Counter(r[-1] for r in rows))
stats["first5502"] = dict(Counter(r[-1] for r in rows if r[1]))
stats["senses"] = len(translations)
stats["next_english"] = next(r[0] for r in rows if r[1] and r[-1] == "의미 미검수")
print(stats)


def unihan(name):
    mapping = {}
    for key, value in table(work / ("unicodetools-" + name + ".txt")):
        ends = key.split("..")
        for i in range(int(ends[0], 16), int(ends[-1], 16) + 1):
            mapping[chr(i)] = value
    return mapping


hangul = unihan("kHangul")
defs = unihan("kDefinition")
with zipfile.ZipFile(up / "k.zip") as z:
    kj = json.loads(z.read(z.namelist()[0]))
korean = defaultdict(set)
for c in kj["characters"]:
    for g in (c.get("readingMeaning") or {}).get("groups", []):
        korean[c["literal"]].update(
            x["value"] for x in g["readings"] if x["type"] == "korean_h"
        )
hanja = {c: (meaning, sound) for c, meaning, sound in table(out / "hanja.tsv")}
kr = []
evidence = []
for x in read(Path("../words/ja_kanji_dict.json")):
    c = x["char"]
    allowed = {i.split(":")[0] for i in hangul.get(c, "").split()}
    old = {
        i.strip().split()[-1]
        for i in (x.get("koreanReading") or "").split("/")
        if i.strip()
    }
    confirmed = allowed & korean[c]
    status = "뜻 미검수"
    if c in hanja and hanja[c][1] in confirmed and defs.get(c):
        kr.append([c, *hanja[c]])
        status = "뜻·독음 선별"
    elif not confirmed:
        status = "독음 대조 보류"
    evidence.append([x["unicode"], bool(old & allowed), len(confirmed), status])
save(out / "hanja6.csv", "ID 원본일부독음일치 교차독음수 결과", evidence)
save(rights / "hanja.tsv", "character meaning sound", kr)
stats["hanja"] = dict(Counter(r[-1] for r in evidence))
stats["next_hanja"] = next(r[0] for r in evidence if r[-1] != "뜻·독음 선별")
print("hanja", len(kr), set(hanja) - {r[0] for r in kr})
# Use full JMdict only for the held rows, keeping exact sense restrictions.
held = {
    r["ID"]: r["대조 결과"]
    for r in records(out / "jm-fields.csv")
    if r["일영 배포"] == "보류"
}
pending = {}
for p in Path("../words").glob("ja_*.json"):
    for x in read(p):
        if x.get("id") in held:
            pending[x["term"], x["reading"]] = x["id"]
assert len(pending) == len(held) == 1165
candidates = defaultdict(list)
forms = {t for t, r in pending}


def applies(keys, item):
    return "*" in keys or item in keys


with zipfile.ZipFile(work / "full.zip") as z:
    with z.open(z.namelist()[0]) as f:
        for rawline in f:
            if rawline.startswith(b'"tags":'):
                tags = json.loads(rawline.decode().strip().rstrip(",")[7:])
            if not rawline.startswith(b'{"id":'):
                continue
            w = json.JSONDecoder().raw_decode(rawline.decode())[0]
            for form in w["kanji"] + w["kana"]:
                t = form["text"]
                if t not in forms or "sK" in form["tags"]:
                    continue
                for kana in w["kana"]:
                    r = kana["text"]
                    if "sk" in kana["tags"] or (t, r) not in pending:
                        continue
                    if "appliesToKanji" in form:
                        if t != r:
                            continue
                    elif not applies(kana["appliesToKanji"], t):
                        continue
                    glosses = []
                    for s in w["sense"]:
                        if not applies(s["appliesToKanji"], t) or not applies(
                            s["appliesToKana"], r
                        ):
                            continue
                        en = [g["text"] for g in s["gloss"] if g["lang"] == "eng"]
                        if not en:
                            continue
                        labels = (
                            form["tags"]
                            + kana["tags"]
                            + s["partOfSpeech"]
                            + s["misc"]
                            + s["field"]
                            + s["dialect"]
                        )
                        label = ", ".join(dict.fromkeys(tags[k] for k in labels))
                        glosses.append(
                            ("[" + label + "] " if label else "") + "; ".join(en)
                        )
                    if glosses:
                        candidates[pending[t, r]].append(
                            [t, r, "", "\n".join(glosses), w["id"]]
                        )
assert len(candidates) > 0
jp = []
report = []
for ident in sorted(held):
    options = candidates[ident]
    status = "복수 ID" if options else "쌍·적용 뜻 미확인"
    if len(options) == 1:
        jp.extend(options)
        status = "원본 재구성"
    report.append([ident, held[ident], "/".join(o[4] for o in options), status])
stats["ja"] = dict(Counter(r[-1] for r in report))
stats["next_ja"] = next(r[0] for r in report if r[-1] != "원본 재구성")
save(out / "ja6.csv", "ID 이전판정 원본ID 결과", report)
print(stats)
Path("src/decks/supplement.txt").write_text(
    "[\n"
    + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in jp)
    + "\n]\n"
)
# Keep legacy and new materials separate. Text review markers are scoped to the pinned rows.
levels = defaultdict(set)
deps = Path("../audit/node_modules")


def visit(node):
    if node.get("type") == "vocabularyItem":
        levels["ja", node["word"]].add(node["category"].upper())
    for child in node.get("children", []):
        visit(child)


visit(read(deps / "@polyglot-bundles/ja-jlpt-syllabi/src/generated/jlpt-syllabus.json"))
cefr = (deps / "cefr-analyzer/src/vocabulary/dict.ts").read_text()
for w in json.loads(cefr[cefr.index("[") : cefr.rindex("]") + 1]):
    if w.get("cefr"):
        levels["en", w["word"].lower()].add(w["cefr"].upper())
legacy = []
legacy_hashes = {r["기존 파일"]: r["SHA256"] for r in records(out / "legacy.csv")}
for p in sorted(Path("src/decks/data").glob("*.txt")):
    assert digest(p) == legacy_hashes[p.name]
    for i, line in enumerate(p.read_text().splitlines(), 1):
        t, r, m, e = line.split("|")
        labels = sorted(levels[p.stem[:2], t.lower()])
        marker = "문맥 대조" if i <= 5 and p.stem in ["en-basic", "ja-n5"] else "미검수"
        legacy.append(
            [p.name, i, marker, marker, marker, "/".join(labels) or "미검수", "미검수"]
        )
save(out / "legacy6.csv", "파일 행 뜻 예문 번역 비공식난이도 출처권리", legacy)
new = []
batch = {"en-" + str(n) for n in [305, 307, 309, 311, 314, 315, 316, 318]} | {
    "ja-" + str(n) for n in [330, 331, 332, 333, 335, 336, 337, 338]
}
for r in records(Path("../audit/cards-5.csv")):
    marker = "문맥 대조" if r["ID"] in batch else None
    new.append(
        [
            r["ID"],
            r["파일"],
            *[marker or r[k] for k in ["뜻", "예문", "번역"]],
            r["원본등급"],
            r["비교등급"],
            r["난이도"],
            "미검수",
        ]
    )
assert (
    len(new) == 1582
    and len(legacy) == 400
    and sum(r[2] == "문맥 대조" for r in new) == 16
)
save(out / "cards6.csv", "ID 파일 뜻 예문 번역 원등급 비공식비교 난이도 재배포", new)
stats["next_card"] = {
    file: next((r[0] for r in new if r[1] == file and r[2] == "미검수"), None)
    for file in sorted(set(r[1] for r in new))
}
stats["legacy_level_hits"] = sum(r[5] != "미검수" for r in legacy)
stats["legacy_reviewed"] = 10
stats["new_card_batch"] = 16
stats["total_search"] = prev["released"] + len(jp) + len(reviewed)
stats["held_search"] = 47566 - stats["total_search"]
stats["sha256"] = {
    str(p): digest(p)
    for p in sorted(rights.iterdir()) + [Path("src/decks/supplement.txt")]
}
(out / "release6.json").write_text(
    json.dumps(stats, ensure_ascii=False, indent=2) + "\n"
)

# Export private item-level reports. Never send the mixed input to the web build.
decisions = {r[0]: r[-1] for r in rows + evidence + report}
assert len(decisions) == 21276 + 2694 + 1165
cards = {r[0]: r for r in new}
korean_pairs = defaultdict(list)
for word, ko, kid, wn in translations:
    korean_pairs[word].append(ko)
sounds = dict(table(rights / "ipa.tsv")[1:])
han = {c: m + " · " + r for c, m, r in kr}
per_file = defaultdict(Counter)
for group in ["lookup", "cards"]:
    source = Path("../audit") / (group + "-5.csv")
    target = Path("../audit") / (group + "-6.csv")
    with (
        source.open(encoding="utf-8-sig", newline="") as f,
        target.open("w", encoding="utf-8-sig", newline="") as g,
    ):
        reader = csv.DictReader(f)
        writer = csv.writer(g)
        writer.writerow(
            ["5차 " + k for k in reader.fieldnames]
            + [
                "6차 검색",
                "6차 판정",
                "영어 IPA",
                "새 한국어 뜻",
                "추가 일영 풀이",
                "카드 뜻",
                "카드 예문",
                "카드 번역",
                "카드 재배포",
            ]
        )
        for rec in reader:
            ident = rec["ID"]
            term = rec["표제어"]
            decision = decisions.get(ident, "일영 유지")
            ok = bool(rec["빌드 영어 뜻"]) or decision in ["원본 재구성", "선별 명사"]
            if group == "lookup":
                per_file[rec["파일"]]["수록" if ok else "보류"] += 1
            card = cards.get(ident)
            en = term.lower() if rec["언어"] == "en" else ""
            gloss = candidates[ident][0][3] if decision == "원본 재구성" else ""
            if gloss.startswith(("=", "+", "-", "@")):
                gloss = "'" + gloss
            writer.writerow(
                [
                    *rec.values(),
                    "수록" if ok else "보류",
                    decision,
                    sounds.get(en, ""),
                    " / ".join(korean_pairs[en])
                    if en
                    else han.get(term, "")
                    if rec["언어"] == "kanji"
                    else "",
                    gloss,
                    *(card[2:5] + [card[-1]] if card else ["해당없음"] * 4),
                ]
            )
assert sum(s["수록"] for s in per_file.values()) == stats["total_search"]
save(
    out / "files6.csv",
    "원본 검색수록 검색보류",
    [[f, s["수록"], s["보류"]] for f, s in sorted(per_file.items())],
)
