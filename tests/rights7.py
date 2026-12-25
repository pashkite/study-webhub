"""Check released sense-level evidence and the fail-closed extractor offline."""

import csv, sys, json, urllib.parse, hashlib
from pathlib import Path

sys.path.insert(0, "scripts")
from checkpoint7 import extract

root = Path("public/rights")
report = json.loads(Path("audit/release7.json").read_text())
for key, digest in (
    report["release"]
    | json.loads(Path("audit/release8.json").read_text())["release"]
    | json.loads(Path("audit/release9.json").read_text())["release"]
    | json.loads(Path("audit/release10.json").read_text())["release"]
).items():
    assert hashlib.sha256((root / key).read_bytes()).hexdigest() == digest
    notice = (root / "index.html").read_text()
    if key != "index.html":
        assert key in notice
old = json.loads(Path("src/decks/verified.txt").read_text()) + json.loads(
    Path("src/decks/supplement.txt").read_text()
)
jp = {(t, r) for t, r, _, _, _ in old}
prior = {r.split("\t")[0] for r in (root / "kengdic.tsv").read_text().splitlines()[1:]}
ids = set()
for lang in ("en", "ja", "kanji"):
    with (root / f"sense-{lang}.tsv").open() as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    assert len(rows) == report["results"][lang]["추가"]
    assert len({r["term"] for r in rows}) == len(rows)
    for row in rows:
        assert row["kind"] == lang and row["sense"] not in ids
        ids.add(row["sense"])
        assert (
            row["pos"]
            and row["gloss"]
            and not set(row)
            - set("term kind reading pos gloss sense link check".split())
        )
        url = urllib.parse.urlsplit(row["link"])
        assert url.scheme == "https"
        if lang != "kanji":
            assert url.netloc == "ko.wiktionary.org"
            assert (
                urllib.parse.unquote(url.path).replace("_", " ")
                == "/wiki/" + row["term"]
            )
        else:
            assert (
                url.netloc == "www.unicode.org"
                and url.query == "codepoint=%04X" % ord(row["term"])
            )
        if lang == "en":
            assert row["term"] not in prior
        else:
            assert (row["term"], row["reading"]) in jp
for filename, n in [("status7", 47566), ("legacy7", 400), ("cards7", 1582)]:
    with open("audit/" + filename + ".csv") as f:
        assert len(list(csv.DictReader(f))) == n
# Synthetic fixtures for rejection logic only. Never imported into the app.
fixture = {
    "lang_code": "en",
    "lang": "영어",
    "word": "test",
    "pos": "noun",
    "senses": [{"glosses": ["시험."], "examples": [{"text": "excluded"}]}],
}
assert list(extract(fixture))[0][2] == "시험" and "excluded" not in repr(
    list(extract(fixture))
)
for bad in [
    {"lang": "일본어"},
    {"word": "-test"},
    {"pos": "form"},
    {"source": "external"},
    {"license": "other"},
    {"tags": ["no-gloss"]},
    {"form_of": [{}]},
    {"senses": [{"glosses": []}]},
    {"senses": [{"glosses": ["시험"], "alt_of": [{}]}]},
]:
    assert not list(extract(fixture | bad))
print(
    "Verified links, source files, sense keys, row counts and rejection tests:",
    len(ids),
)
