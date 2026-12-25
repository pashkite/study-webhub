"""Pinned comparisons. Private input and evidence stay outside the app."""

from collections import defaultdict, Counter
from pathlib import Path
import csv, json, sqlite3, hashlib, gzip, zipfile, re, html, struct, urllib.request, urllib.parse, sys

work = Path("../audit/seven")
out = Path("audit")
rights = Path("public/rights")
load = lambda p: json.loads(p.read_text())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()


def save(p, headers, rows):
    with p.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(
            f, delimiter="\t" if p.suffix == ".tsv" else ",", lineterminator="\n"
        )
        w.writerow(headers.split())
        w.writerows(rows)


def table(p):
    with p.open(encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)


def page(word):
    return "https://ko.wiktionary.org/wiki/" + urllib.parse.quote(
        word.replace(" ", "_"), safe=""
    )


def safe(s):
    return bool(re.fullmatch("[가-힣]{1,10}(?: [가-힣]{1,6})?", s)) and not re.search(
        "활용형|분사형|과거형|로마자|줄임말|동의어|약어|접미사|변형|복수형|줄인 말|표기|어미|준말|다른 말|속어|비속어|욕설",
        s,
    )


def simple(s):
    return s.strip().removesuffix(".").strip()


POS = {"noun": "명사", "verb": "동사", "adj": "형용사", "adv": "부사"}


def extract(e):
    """Raw Wiktextract fields only; never propagate media, quotations or examples."""
    w = e.get("word", "")
    lang = e.get("lang_code")
    if (
        lang not in ("en", "ja", "ko", "zh", "mul")
        or not w
        or w != w.strip()
        or re.search(r"[\x00-\x1f:#/\[\]{}]", w)
    ):
        return
    if lang in ("en", "ja", "ko") and e.get("lang") not in (
        None,
        {"en": "영어", "ja": "일본어", "ko": "한국어"}[lang],
    ):
        return
    if e.get("pos") in ("form", "unknown", "abbrev", "suffix", "prefix", "name"):
        return
    if lang == "en" and not re.fullmatch("[a-z]+(?:[ '-][a-z]+)*", w):
        return
    for i, s in enumerate(e.get("senses", []), 1):
        gs = s.get("glosses") or []
        if len(gs) != 1 or not safe(simple(gs[0])):
            continue
        if any(
            o.get(k)
            for k in (
                "tags",
                "raw_tags",
                "form_of",
                "alt_of",
                "note",
                "topics",
                "source",
                "license",
                "references",
                "attribution",
                "copyright",
            )
            for o in (s, e)
        ):
            continue
        if any(
            re.search(
                r"인용|저작권|라이선스|외부 출처|출전|퍼블릭 도메인|번역투|활용형",
                str(o.get("categories", "")),
            )
            for o in (e, s)
        ):
            continue
        yield (
            w,
            e.get("pos", ""),
            simple(gs[0]),
            s.get("id")
            or "local-"
            + hashlib.sha256(
                json.dumps([e, i], ensure_ascii=False, sort_keys=True).encode()
            ).hexdigest()[:18],
        )


def prepare():
    work.mkdir(exist_ok=True, parents=True)
    for name, ref in load(out / "references7.json").items():
        p = work / name
        if not p.exists():
            p.write_bytes(urllib.request.urlopen(ref["url"]).read())
        assert sha(p) == ref["sha256"], name
    assert (
        sha(work.parent / "lookup-6.csv")
        == "03f05bc27fe38403c1c5996be5600243390a9460bbe6a1f7363487198deba0c5"
    )
    assert (
        sha(work.parent / "cards-6.csv")
        == "95d2e2bbb7464517c346ae6a26f3e56273d5b1cb06e657d88ee05d0db7ee4050"
    )
    for k in ("kHangul", "kDefinition"):
        name = "unicodetools-" + k + ".txt"
        assert (
            sha(work.parent / "six" / name)
            == load(out / "references6.json")[name]["sha256"]
        )
    assert (
        sha(work.parent / "private/up/kengdic-kengdic.tsv")
        == load(out / "release.json")["references"]["kengdic-kengdic.tsv"]
    )
    assert (
        sha(work.parent / "private/up/k.zip")
        == "5017ea93c0f911ad5b7b4b143d3415973aad5b87eb3af09700a78d43197e2c9c"
    )


def stardict():
    with zipfile.ZipFile(work / "wiktionary-en-ko-stardict.zip") as z:
        root = "wiktionary-en-ko/wiktionary-en-ko."
        data = gzip.decompress(z.read(root + "dict.dz"))
        idx = z.read(root + "idx")
        (rights / "wiktionary-upstream.md").write_bytes(
            z.read("wiktionary-en-ko/README.txt")
        )
        i = 0
        while i < len(idx):
            j = idx.index(b"\0", i)
            t = idx[i:j].decode()
            offset, n = struct.unpack_from(">II", idx, j + 1)
            i = j + 9
            yield t, data[offset : offset + n].decode()


def unihan(k):
    result = {}
    for line in (
        (work.parent / "six" / ("unicodetools-" + k + ".txt")).read_text().splitlines()
    ):
        key, val = line.split("\t")
        ends = key.split("..")
        for i in range(int(ends[0], 16), int(ends[-1], 16) + 1):
            result[chr(i)] = val
    return result


def enkey(s):
    return re.sub(r"^(an?|the|to) ", "", s.strip().lower())


def explicit_hanja(e):
    return (
        e.get("lang") == "한자"
        and e.get("lang_code") == "unknown"
        and e.get("pos") == "unknown"
        and bool(re.fullmatch(r"[㐀-䶿一-鿿]", e.get("word", "")))
    )


def raw_audit(p, candidates):
    """Optional full snapshot. Kept in separate evidence until version and rights are established."""
    byterm = defaultdict(list)
    for r in candidates:
        lang, id, t = r["5차 언어"], r["5차 ID"], r["5차 표제어"]
        byterm[lang, t.lower() if lang == "en" else t].append(id)
    stats = Counter()
    matches = defaultdict(set)
    with (
        gzip.open(p, "rt", encoding="utf8") as f,
        (work / "raw-evidence.jsonl").open("w") as dest,
    ):
        for line in f:
            e = json.loads(line)
            lang = e.get("lang_code")
            w = e.get("word", "")
            stats[str(lang)] += len(e.get("senses", []))
            if not w or w != w.strip() or re.search("[#:/{}]", w):
                continue
            if explicit_hanja(e):
                # Keep untyped Hanja as private candidates only. No meaning or reading approval.
                for ident in byterm["kanji", w]:
                    stats["explicit_hanja_candidates"] += 1
                    for _, _, g, key in extract(
                        {**e, "lang_code": "mul", "pos": "hanja"}
                    ):
                        print(
                            json.dumps(
                                [
                                    ident,
                                    "hanja-unreviewed",
                                    "unknown",
                                    key,
                                    w,
                                    g,
                                    page(w),
                                ],
                                ensure_ascii=False,
                            ),
                            file=dest,
                        )
                continue
            for term, pos, g, key in extract(e):
                kind = (
                    "kanji" if lang in ("ko", "zh", "mul") and len(term) == 1 else lang
                )
                for ident in byterm[kind, term]:
                    matches[ident].add((lang, pos, g, key))
                    print(
                        json.dumps(
                            [ident, lang, pos, key, term, g, page(term)],
                            ensure_ascii=False,
                        ),
                        file=dest,
                    )
            if lang == "ko" and re.fullmatch("[가-힣]+", w):
                for tr in e.get("translations", []):
                    for ident in byterm[tr.get("lang_code"), tr.get("word")]:
                        print(
                            json.dumps(
                                [ident, "reverse", tr.get("sense"), w, page(w)],
                                ensure_ascii=False,
                            ),
                            file=dest,
                        )
    save(
        work / "raw-status.csv",
        "ID 직접후보수 판정",
        [
            [
                r["5차 ID"],
                len(matches[r["5차 ID"]]),
                "단일 후보·미검수"
                if len(matches[r["5차 ID"]]) == 1
                else "모호 또는 미확인",
            ]
            for r in candidates
        ],
    )
    (work / "raw-stats.json").write_text(json.dumps([sha(p), stats]))


def main():
    prepare()
    candidates = list(table(work.parent / "lookup-6.csv"))
    assert len(candidates) == 47566
    if len(sys.argv) > 1:
        raw_audit(Path(sys.argv[1]), candidates)
    stats = {}
    (rights / "CC-BY-SA-4.0.md").write_bytes((work / "CC-BY-SA-4.0.md").read_bytes())
    (rights / "libhangul-notice.md").write_bytes(
        b"".join((work / "hanja.txt").read_bytes().splitlines(True)[:26])
    )
    assert (
        sha(work / "wiktionary-en-ko-stardict.zip")
        == next(
            d
            for d in load(out / "references7.json").values()
            if d["url"].endswith("stardict.zip")
        )["sha256"]
    )
    ko = defaultdict(list)
    ids = defaultdict(set)
    en_tr = defaultdict(set)
    direct = defaultdict(list)
    words = set()
    posmap = {"타동사": "동사", "자동사": "동사"}
    for word, body in stardict():
        words.add(word)
        for label, tag, items in re.findall(
            r'<div class="pos"><font color="green">([^<]+)</font></div><(ol|ul)>(.*?)</\2>',
            body,
            re.S,
        ):
            pos = posmap.get(label, label)
            if pos not in POS.values():
                continue
            if tag == "ol":
                for item in re.findall("<li>(.*?)</li>", items, re.S):
                    gloss = simple(html.unescape(item.split("<div")[0]))
                    direct[word, pos].append(gloss)
            else:
                for pair in re.findall("<li>(.*?)</li>", items, re.S):
                    if "<i>" not in pair:
                        continue
                    for value in re.findall("<b>([가-힣 ]+)</b>", pair):
                        en_tr[word, pos].add(value)
    december = next(
        r
        for r in load(work / "manifest.json")["dictionaries"]
        if r["id"] == "wiktionary-en-ko" and r["format"] == "stardict"
    )
    stats["december"] = next(
        x for x in december["sources"] if x["id"] == "kowiktionary-en"
    )
    assert (
        stats["december"]["extracted"] == "2026-12-19"
        and stats["december"]["dump"] == "2026-12-01"
    )
    stats["stardict"] = [len(words), sum(map(len, direct.values()))]
    for line in (work / "en.jsonl").open():
        e = json.loads(line)
        if e.get("lang_code") != "en" or e.get("lang") != "영어":
            continue
        for w, pos, g, key in extract(e):
            if (
                pos in POS
                and key.startswith("ko-")
                and e.get("pos_title", POS[pos]) in (POS[pos], "타동사", "자동사")
            ):
                ids[w, POS[pos], g].add(key)
    for line in (work / "tr.jsonl").open():
        e = json.loads(line)
        if e["p"] not in POS:
            continue
        for w, sense, _ in e["tr"]:
            if sense and safe(w):
                en_tr[e["w"], POS[e["p"]]].add(w)
    with (work.parent / "private/up/kengdic-kengdic.tsv").open() as f:
        for r in csv.DictReader(f, delimiter="\t", quoting=csv.QUOTE_NONE):
            if safe(r["surface"]):
                ko[enkey(r["gloss"])].append(r["surface"])
    db = sqlite3.connect(
        "file:" + str(work / "ko.sqlite") + "?mode=ro&immutable=1", uri=True
    )
    db.execute("pragma trusted_schema=off")
    stats["ja_source"] = {
        k: v
        for k, v in db.execute(
            "select * from metadata where key like 'source.wiktionary.%'"
        )
    }
    ja = {
        (w, r): (m, i, url)
        for w, r, m, i, url in db.execute(
            "select written,reading,meaning,source_id,source_url from meanings where source='wiktionary' and license='CC BY-SA 4.0'"
        )
    }
    jl = load(work / "jlpt.json")["words"]
    built = {
        (t, r): (g, ref)
        for f in ("verified", "supplement")
        for t, r, _, g, ref in load(Path("src/decks/" + f + ".txt"))
    }
    existing = {
        line.split("\t")[0]
        for line in (rights / "kengdic.tsv").read_text().splitlines()[1:]
    }
    previous = {
        line.split("\t")[0]
        for line in (rights / "hanja.tsv").read_text().splitlines()[1:]
    }
    hang = unihan("kHangul")
    defs = unihan("kDefinition")
    lib = defaultdict(list)
    for line in (work / "hanja.txt").read_text().splitlines():
        parts = line.split(":")
        if len(parts) == 3 and len(parts[1]) == 1:
            lib[parts[1]].append((parts[0], parts[2]))
    with zipfile.ZipFile(work.parent / "private/up/k.zip") as z:
        kj = json.loads(z.read(z.namelist()[0]))
    readings = defaultdict(set)
    for c in kj["characters"]:
        for group in (c.get("readingMeaning") or {}).get("groups", []):
            readings[c["literal"]].update(
                r["value"] for r in group["readings"] if r["type"] == "korean_h"
            )
    released = []
    proofs = []
    report = []
    counts = defaultdict(Counter)
    for row in candidates:
        kind, ident, t = row["5차 언어"], row["5차 ID"], row["5차 표제어"]
        r = row["5차 빌드 읽기"] or row["5차 격리본읽기"]
        c = counts[kind]
        reason = "미등재"
        choices = []
        if kind == "en":
            t = t.lower()
            if t in words:
                c["표제어"] += 1
                reason = "직접 풀이 없음"
            if any(direct.get((t, p)) for p in POS.values()):
                c["직접 풀이"] += 1
                reason = "필터 제외"
            for p in POS.values():
                glosses = direct.get((t, p), [])
                for g in glosses:
                    if not safe(g):
                        continue
                    keys = ids[t, p, g]
                    k = g in ko[t]
                    tr = g in en_tr[t, p]
                    proofs.append(
                        [ident, p, "|".join(sorted(keys)), page(t), k, tr, len(glosses)]
                    )
                    if len(glosses) != 1:
                        reason = "복수 뜻"
                        continue
                    if len(keys) != 1:
                        reason = "ID 대조 불충분"
                        continue
                    if not (k or tr):
                        reason = "교차 근거 없음"
                        continue
                    if p == "동사" and not g.endswith("다"):
                        continue
                    choices.append(
                        [
                            kind,
                            t,
                            "",
                            p,
                            g,
                            next(iter(keys)),
                            page(t),
                            "KEngDic" if k else "enwiktionary",
                        ]
                    )
            if t in existing:
                reason = "기존 유지"
                choices = []
        elif kind == "ja":
            gloss, ref = built.get((t, r), ("", ""))
            hit = ja.get((t, r))
            if hit:
                c["표기·읽기"] += 1
                m, key, url = hit
                j = jl.get(t, [])
                agree = bool(j and m in j[2].split("; "))
                english = [
                    enkey(v)
                    for v in re.sub(r"\[[^\]]*\] ", "", gloss)
                    .replace("\n", "; ")
                    .split("; ")
                ]
                bridge = next(
                    (
                        w
                        for w in english
                        if m in ko[w] or any(m in en_tr[w, p] for p in POS.values())
                    ),
                    None,
                )
                reason = "뜻·ID 모호"
                proofs.append(
                    [
                        ident,
                        "JMdict " + ref,
                        key,
                        url,
                        bool(bridge),
                        agree,
                        len(m.split("; ")),
                    ]
                )
                if (
                    safe(m)
                    and "," not in key
                    and url == page(t)
                    and ref
                    and "\n" not in gloss
                ):
                    reason = "교차 근거 없음"
                    if bridge and key.startswith(t + "#"):
                        tags = gloss.partition("]")[0]
                        label = next(
                            (
                                label
                                for code, label in [
                                    ("noun (common)", "명사"),
                                    ("adjectival nouns", "형용동사"),
                                    ("adjective (keiyoushi)", "형용사"),
                                    ("Ichidan verb", "동사"),
                                    ("Godan verb", "동사"),
                                    ("adverb (", "부사"),
                                ]
                                if code in tags
                            ),
                            "",
                        )
                        if label and not re.search(
                            "obsolete|vulgar|derogatory|archaic|slang|offensive|rarely used",
                            tags,
                        ):
                            choices.append(
                                [
                                    kind,
                                    t,
                                    r,
                                    label,
                                    m,
                                    key,
                                    url,
                                    "JMdict " + ref + " · " + bridge,
                                ]
                            )
                        else:
                            reason = "용법·품사 보류"
        else:
            allowed = {s.split(":")[0] for s in hang.get(t, "").split()}
            confirmed = allowed & readings[t] & {v for v, _ in lib[t]}
            if confirmed:
                c["독음 일치"] += 1
            reason = "복수·미확인 독음"
            if t in previous:
                reason = "기존 유지"
            elif len(confirmed) == 1 and row["6차 검색"] == "수록":
                sound = next(iter(confirmed))
                hun = {
                    part[:-2]
                    for v, items in lib[t]
                    if v == sound
                    for part in items.split(", ")
                    if part.endswith(" " + sound) and safe(part[:-2])
                }
                gloss = built.get((t, r), ("", ""))[0]
                common = {enkey(s) for s in re.split("[;,]", defs.get(t, ""))} & {
                    enkey(s) for s in gloss.split("; ")
                }
                matches = hun & {
                    w for term in common for w in ko[term] + list(en_tr[term, "명사"])
                }
                value = sound
                if len(matches) == 1:
                    value = next(iter(matches)) + " · " + sound
                    c["훈음 대조"] += 1
                choices.append(
                    [
                        kind,
                        t,
                        r,
                        "한국 한자음",
                        value,
                        "U+%04X" % ord(t),
                        "https://www.unicode.org/cgi-bin/GetUnihanData.pl?codepoint=%04X"
                        % ord(t),
                        "Unihan+KANJIDIC2+libhangul",
                    ]
                )
        if len(choices) == 1:
            released.extend(choices)
            reason = "추가"
        elif choices:
            reason = "복수 품사"
        c[reason] += 1
        report.append([ident, kind, reason, choices[0][5] if reason == "추가" else ""])
    stats["results"] = counts
    stats["next"] = {
        k: next(
            row[0]
            for row in report
            if row[1] == k and row[2] not in ("추가", "기존 유지")
        )
        for k in counts
    }
    print(json.dumps(stats, ensure_ascii=False))
    save(out / "status7.csv", "ID 구분 결과 근거ID", report)
    save(work / "evidence.csv", "ID 품사또는사전 뜻ID 원문 대응1 대응2 후보수", proofs)
    for lang in counts:
        save(
            rights / ("sense-" + lang + ".tsv"),
            "kind term reading pos gloss sense link check",
            [r for r in released if r[0] == lang],
        )
    assert len({x[0] for x in report}) == 47566 and len(
        {(x[0], x[1], x[2]) for x in released}
    ) == len(released)
    stats["total_search"] = 25578 + counts["en"]["추가"]
    stats["release"] = {
        k: sha(rights / k)
        for k in [
            "sense-en.tsv",
            "sense-ja.tsv",
            "sense-kanji.tsv",
            "wiktionary-upstream.md",
            "CC-BY-SA-4.0.md",
            "libhangul-notice.md",
            "index.html",
        ]
    }
    stats["raw_dump"] = "미확보 · 부분 배포본 기준"
    status = {i: s for i, _, s, _ in report}
    projected = {
        i: item
        for i, item in zip(
            [r[0] for r in report if r[2] == "추가"], released, strict=True
        )
    }
    cardrows = []
    for kind in ("lookup", "cards"):
        with (
            (work.parent / (kind + "-6.csv")).open(encoding="utf-8-sig") as f,
            (work.parent / (kind + "-7.csv")).open(
                "w", encoding="utf-8-sig", newline=""
            ) as target,
        ):
            reader = csv.DictReader(f)
            writer = csv.writer(target)
            writer.writerow(
                reader.fieldnames
                + ["7차 판정", "품사·종류", "한국어 보충", "근거ID", "원문", "대조"]
            )
            for row in reader:
                i = row["5차 ID"]
                item = projected.get(i, [""] * 8)
                writer.writerow([*row.values(), status[i], *item[3:]])
                if kind == "cards":
                    cardrows.append(
                        [
                            i,
                            status[i],
                            row["카드 예문"],
                            row["카드 번역"],
                            row["5차 난이도"],
                            row["카드 재배포"],
                        ]
                    )
    assert len(cardrows) == 1582
    stats["card_overlap"] = sum(r[1] == "추가" for r in cardrows)
    index = {(x[0], x[1]): x for x in released}
    base = load(out / "release6.json")
    legacy = []

    def compare(lang, term, reading, meaning):
        entry = index.get((lang, term.lower() if lang == "en" else term))
        if not entry:
            return "신규 교차 근거 없음"
        if lang == "ja" and reading != entry[2]:
            return "읽기 차이"
        return (
            "뜻 부분 일치"
            if entry[4] in [s.strip() for s in re.split("[,;/]", meaning)]
            else "뜻 차이·확인 필요"
        )

    levels = {(x["파일"], x["행"]): x for x in table(out / "legacy6.csv")}
    hashes = {x["기존 파일"]: x["SHA256"] for x in table(out / "legacy.csv")}
    for p in sorted(Path("src/decks/data").glob("*.txt")):
        assert sha(p) == hashes[p.name]
        for n, line in enumerate(p.read_text().splitlines(), 1):
            t, r, m, e = line.split("|")
            old = levels[p.name, str(n)]
            legacy.append(
                [
                    p.name,
                    n,
                    compare(p.stem[:2], t, r, m),
                    old["뜻"],
                    old["예문"],
                    old["번역"],
                    old["비공식난이도"],
                    old["출처권리"],
                ]
            )
    assert len(legacy) == 400
    save(
        out / "legacy7.csv",
        "파일 행 자동대조 이전뜻검토 예문 번역 비공식난이도 출처권리",
        legacy,
    )
    stats["legacy_checks"] = Counter(x[2] for x in legacy)
    new_matches = {
        r["5차 ID"]: compare(
            r["5차 언어"], r["5차 표제어"], r["5차 격리본읽기"], r["5차 격리본뜻"]
        )
        for r in table(work.parent / "cards-6.csv")
    }
    stats["new_card_checks"] = Counter(new_matches.values())
    save(
        out / "cards7.csv",
        "ID 표제어대조 이전예문 이전번역 난이도 카드권리 자동뜻대조",
        [r + [new_matches[r[0]]] for r in cardrows],
    )
    differences = {i for i, v in new_matches.items() if v.startswith("뜻 차이")} | {
        f"{r[0]}#{r[1]}" for r in legacy if r[2].startswith("뜻 차이")
    }
    assert differences == {r["위치"] for r in table(out / "context7.csv")}

    stats["updated_by_file"] = Counter(
        r["5차 파일"] for r in candidates if r["5차 ID"] in projected
    )
    stats["priority_5502"] = sum(
        x["우선대조"] == "True" and x["ID"] in projected
        for x in table(out / "english6.csv")
    )
    assert stats["total_search"] == base["total_search"] + len(
        [x for x in released if x[0] == "en"]
    )
    stats["legacy_overlap"] = sum(
        (p.stem[:2], line.split("|")[0].lower()) in index
        for p in Path("src/decks/data").glob("*.txt")
        for line in p.read_text().splitlines()
    )
    (out / "release7.json").write_text(
        json.dumps(stats, ensure_ascii=False, indent=2) + "\n"
    )


if __name__ == "__main__":
    main()
