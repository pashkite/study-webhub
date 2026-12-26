"""Offline review of checkpoint 9 joins, keyed by candidate and source sense."""

from collections import Counter, defaultdict
import csv, gzip, io, json, re, zipfile
from pathlib import Path
from checkpoint7 import unihan, table, save, rights, load, sha, enkey

root = Path("../audit/nine")
out = Path("audit")


def tsv(path):
    with path.open() as f:
        return list(csv.DictReader(f, delimiter="\t"))


# Fail closed on changes to the locally reviewed evidence.
if (out / "release10.json").exists():
    for f, h in load(out / "release10.json")["inputs"].items():
        assert sha(root / f) == h, f
for f, h in load(out / "release9.json")["inputs"].items():
    assert sha(root / f) == h
source = {r["5차 ID"]: r for r in table(root / "../lookup-7.csv")}
assert len(source) == 47566
flags = {r["ID"]: r for r in table(out / "status9.csv")}
built = {
    (t, d): (m, g, i)
    for f in ("verified", "supplement")
    for t, d, m, g, i in load(Path(f"src/decks/{f}.txt"))
}
old = {r["candidate"] for r in tsv(rights / "nikl-dec.tsv")}
pool = {r["candidate"]: r for r in tsv(root / "pool.tsv") if r["candidate"] not in old}
assert len(pool) == 520 and len(old) == 111
with zipfile.ZipFile(root / "krdict-20261219-candidate-evidence.zip") as z:
    data = gzip.decompress(z.read("krdict-en-ja-pairs.tsv.gz")).decode("utf-8-sig")
nikl = defaultdict(dict)
for r in csv.DictReader(io.StringIO(data), delimiter="\t"):
    nikl[r["language"], r["surface"], r["reading"]][
        r["entry_id"] + ":" + r["sense_id"]
    ] = r
links = defaultdict(lambda: defaultdict(set))
for r in tsv(root / "links.tsv"):
    links[r["candidate"]][r["niklID"]].add(r["wikiID"])
assert set(links) == {i for i, r in flags.items() if r["both"] == "1"}
print("joins", len(links), sum(map(len, links.values())))
hang = unihan("kHangul")
defs = unihan("kDefinition")
lib = defaultdict(lambda: defaultdict(set))
for line in Path("../audit/seven/hanja.txt").read_text().splitlines():
    parts = line.split(":")
    if len(parts) == 3:
        v, t, desc = parts
        for part in desc.split(", "):
            if part.endswith(" " + v):
                lib[t][v].add(part[: -len(v) - 1])
            else:
                lib[t][v].add("")
with zipfile.ZipFile("../audit/private/up/k.zip") as z:
    kj = json.loads(z.read(z.namelist()[0]))
readings = defaultdict(set)
for c in kj["characters"]:
    for group in (c.get("readingMeaning") or {}).get("groups", []):
        readings[c["literal"]].update(
            r["value"] for r in group["readings"] if r["type"] == "korean_h"
        )
previous = {r["term"]: r for r in tsv(rights / "sense-kanji.tsv")}
base = {r["character"] for r in tsv(rights / "hanja.tsv")}
hrows = []
for i, r in flags.items():
    if r["hanja"] != "1":
        continue
    t = source[i]["5차 표제어"]
    sounds = (
        {s.split(":")[0] for s in hang.get(t, "").split()} & readings[t] & set(lib[t])
    )
    v = next(iter(sounds)) if len(sounds) == 1 else ""
    prior = previous.get(t, {})
    d = prior.get("reading", "")
    eng = built.get((t, d), ("", "", ""))[1]
    common = {enkey(s) for s in re.split("[;,]", defs.get(t, ""))} & {
        enkey(s) for s in eng.split("; ")
    }
    common.discard("")
    if t in base or " · " in prior.get("gloss", ""):
        reason = "prior"
    elif not v or prior.get("gloss") != v:
        reason = "reading-hold"
    elif not common:
        reason = "definition-hold"
    else:
        reason = "review"
    hrows.append(
        [i, t, v, "/".join(sorted(lib[t][v])), "/".join(sorted(common)), reason]
    )
save(root / "han10.tsv", "ID term sound hun common result", hrows)
print(Counter(x[-1] for x in hrows))
# Manual selections from pool.tsv. English senses also have a reverse translation.
english = set(
    """insurance air productivity expense cancellation concept conscience contrast diversification switch potter divorce antenna mood cemetery footwear mainland thickness lighter civilization negotiation excitement librarian anachronism anonymity anthracite baptism bribe chalk corpse crow disappointment escalator excavation fluidity foal footprint heredity hoe hypocrisy mourning mysticism nearsightedness patriotism postponement reconciliation reelection""".split()
)
# Require the selected meaning's English anchor in the matched JMdict record.
anchors = dict(
    pair.split("=")
    for pair in """両替=money_exchange 安心=peace_of_mind 今日=today 昨日=yesterday 天気=weather 友達=friend 会社=company 勉強=study 野菜=vegetable 台所=kitchen 朝=morning 妹=younger_sister 学生=student 花瓶=vase 紙=paper 黄色=yellow 茶色=brown 電気=electricity 夏=summer 東=east 店=shop 夕方=evening 準備=preparation 約束=promise 意見=opinion 習慣=habit 安全=safety 危険=danger 場所=place 自由=freedom 夫=husband 森=forest 教育=education 米=rice 息子=son 翻訳=translation 娘=daughter 競争=competition 湖=lake 指=finger 記憶=memory 不満=dissatisfaction 参考=reference 出版=publication 冗談=joke 食欲=appetite 食糧=food 成功=success 泡=foam 学者=scholar 感謝=gratitude 健康=health 氷=ice 胡椒=pepper 金星=venus 銀河=galaxy 拳=fist 鍵盤=keyboard 狐=fox 国土=territory 根絶=eradication 殺害=murder 産卵=spawning 治癒=healing 蛇=snake 書架=bookshelf 除去=removal 消費税=consumption_tax 推論=inference 水銀=mercury 水晶=crystal 水星=mercury 西瓜=watermelon 戦場=battlefield 洗濯機=washing_machine 喪失=loss 苔=moss 窒素=nitrogen 鳥類=birds 東京=tokyo 桃=peach 動脈=artery 匿名=anonymity 日本語=japanese 白菜=cabbage 批准=ratification 飛行船=airship 平泳ぎ=breaststroke 米国=united_states 忘却=forget 北極=north_pole 目的地=destination 薬学=pharmacy 錬金術=alchemy 顧客=customer 入り口=entrance 荒野=wilderness 餓死=starvation 胡瓜=cucumber 子犬=puppy 漁民=fishermen 農作物=crops""".split()
)
hun = dict(
    x.split("=")
    for x in """万=일만 世=세상 了=마칠 互=서로 亭=정자 伴=짝 伸=펼 似=같을 低=낮을 住=살 余=남을 佳=아름다울 促=재촉할 信=믿을 倍=갑절 倣=본뜰 側=곁 像=형상 僧=중 再=거듭 冒=무릅쓸 冠=갓 冥=어두울 冷=찰 凸=볼록할 凹=오목할 刻=새길 削=깎을 割=벨 助=도울 勉=힘쓸 動=움직일 勝=이길 包=쌀 危=위태할 只=다만 叱=꾸짖을 各=각각 同=같을 吐=토할 否=아닐 含=머금을 啓=열 嘲=조롱할 園=동산 埋=묻을 基=터""".split()
)
hanrelease = []
for row in hrows:
    i, t, v, options, bridge, reason = row
    if t in hun:
        assert reason == "review" and hun[t] in options.split("/")
        hanrelease.append([t, hun[t], v])
        row[-1] = "added"
assert len(hanrelease) == len(hun)
save(
    out / "hanja10.csv",
    "ID code soundMatches meaningBridge result",
    [
        [
            i,
            "U+%04X" % ord(t),
            len(
                {s.split(":")[0] for s in hang.get(t, "").split()}
                & readings[t]
                & set(lib[t])
            ),
            int(bool(bridge)),
            reason,
        ]
        for i, t, v, opts, bridge, reason in hrows
    ],
)
save(rights / "hun10.tsv", "term hun sound", hanrelease)
added = {}
for i, r in pool.items():
    t = r["term"]
    if t in english:
        assert r["reverse"] == "True"
    elif t in anchors:
        m, g, ref = built[t, r["reading"]]
        assert ref == r["jmdict"] and not m
        if anchors[t].replace("_", " ") not in g.lower() or "noun (common)" not in g:
            print("hold", t, g[:80])
            continue
    else:
        continue
    assert r["pos"] == "명사" and r["sense"] in links[i]
    added[i] = r["sense"]
print("added", Counter(pool[i]["language"] for i in added))
release = []
for i, sense in added.items():
    r = pool[i]
    n = nikl[r["language"], r["term"], r["reading"]][sense]
    assert n["Korean"] == r["meaning"] and n["Korean_POS"] == r["pos"]
    assert (
        n["source_URL"]
        == r["url"]
        == "https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo="
        + sense.split(":")[0]
    )
    release.append(
        [
            r[f]
            for f in "language term reading meaning sense url candidate jmdict pos".split()
        ]
    )
save(
    rights / "nikl10.tsv",
    "language term reading meaning sense url candidate jmdict pos",
    release,
)
prior = {
    (r["term"], r["reading"])
    for f in ["nikl-ja", "sense-ja"]
    for r in tsv(rights / (f + ".tsv"))
}
oldSense = {r["candidate"]: r["sense"] for r in tsv(rights / "nikl-dec.tsv")}
words = []
senses = []
reasons = Counter()
for i, group in sorted(links.items()):
    r = source[i]
    l, t = r["5차 언어"], r["5차 표제어"]
    if l == "en":
        t = t.lower()
    d = (r["5차 빌드 읽기"] or r["5차 격리본읽기"]) if l == "ja" else ""
    ns = nikl[l, t, d]
    raw = r["5차 격리본뜻"]
    pieces = {s.strip() for s in re.split("[;,/]", raw)}
    same = {id for id in group if ns[id]["Korean"] in pieces}
    assert bool(same) == bool(int(flags[i]["current"]))
    if i in pool:
        assert same == {pool[i]["sense"]}
    existing = flags[i]["prior"] == "1" if l == "en" else (t, d) in prior
    # Prior-key is not evidence that a particular sense was already displayed.
    compact = {re.sub(r"\s+", "", part) for part in pieces}
    display = {
        s.strip()
        for fld in ["한국어 보충", "새 한국어 뜻"]
        for s in re.split("[;,/\n]", r[fld])
    }
    relation = (
        "exact"
        if same
        else "supplement"
        if any(ns[j]["Korean"] in display for j in group)
        else "spacing"
        if any(re.sub(r"\s+", "", ns[j]["Korean"]) in compact for j in group)
        else "multiple"
        if len(group) > 1
        else "different"
    )
    if i in added:
        result = "added"
    elif i in old:
        result = "cp9"
    elif existing:
        result = "prior-key"
    elif not same:
        result = "no-exact"
    elif len(same) > 1:
        result = "multiple-current"
    elif i not in pool:
        result = "no-built-key" if (t, d) not in built else "join-review"
    elif pool[i]["pos"] != "명사":
        result = "pos-review"
    elif len(ns) > 1 or int(pool[i]["K"]) > 1:
        result = "polysemy-review"
    else:
        result = "usage-review"
    if i in pool:
        reasons[result] += 1
    words.append(
        [i, l, len(ns), len(group), len(same), int(i in pool), relation, result]
    )
    for id, wiki in sorted(group.items()):
        match = id in same
        decision = (
            "added"
            if added.get(i) == id
            else "cp9"
            if oldSense.get(i) == id
            else "hold"
        )
        senses.append([i, id, len(wiki), int(match), decision])
save(
    out / "status10.csv",
    "ID language sourceSenses pairedSenses currentSenses pool520 relation result",
    words,
)
save(out / "senses10.csv", "ID niklID wikiCount current decision", senses)
report = dict(
    inputs={
        f: sha(root / f)
        for f in [
            "pool.tsv",
            "links.tsv",
            "../private/up/k.zip",
            "../seven/hanja.txt",
            "../six/unicodetools-kHangul.txt",
            "../six/unicodetools-kDefinition.txt",
        ]
    },
    pool=reasons,
    relation=Counter(row[-2] for row in words),
    words=Counter(row[-1] for row in words),
    senseMatches=sum(row[-2] for row in senses),
    uniqueNikl=len({row[1] for row in senses}),
    hanja=Counter(row[-1] for row in hrows),
    release={f: sha(rights / f) for f in ["index.html", "nikl10.tsv", "hun10.tsv"]},
)
print(
    report["pool"],
    report["words"],
    report["senseMatches"],
    report["uniqueNikl"],
    report["hanja"],
)
(out / "release10.json").write_text(json.dumps(report, indent=2) + "\n")
