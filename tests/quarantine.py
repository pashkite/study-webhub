"""Run after npm run build, including on a clean checkout."""

import json
import re
from pathlib import Path

dist = Path("dist")
sw = (dist / "sw.js").read_text()
precache = json.loads(re.search(r"const PRECACHE = (\[.*?\]);", sw)[1])
assert all((dist / path.lstrip("/")).is_file() for path in precache)
assert not any("lookup-" in path for path in precache)
assert not Path("src/decks/library").exists()
dictionary = [dist / path.lstrip("/") for path in precache if path.endswith(".dict")]
assert len(dictionary) > 1 and max(p.stat().st_size for p in dictionary) <= 400000
assert set(dictionary) == set((dist / "assets").glob("*.dict"))
rows = [r for file in dictionary for r in json.loads(file.read_text())]
approved = [
    r
    for name in ["verified", "supplement"]
    for r in json.loads(Path(f"src/decks/{name}.txt").read_text())
]
assert len(rows) == 25444 and sorted(rows) == sorted(approved)
assert all(not r[2] and "search-only" not in r[3] for r in rows)
assert len({(r[0], r[1], r[4]) for r in rows}) == len(rows)
for f in Path("public/rights").iterdir():
    assert "/rights/" + f.name in precache
    assert (dist / "rights" / f.name).read_bytes() == f.read_bytes()
assert max(p.stat().st_size for p in (dist / "assets").glob("*.js")) < 500000
for p in dist.rglob("*"):
    if not p.is_file():
        continue
    assert not re.match(r"lookup-|ja_|en_", p.name)
    assert p.suffix not in {".json", ".csv", ".gz", ".txt", ".zip"}
    if p.suffix in {".js", ".html"}:
        text = p.read_text()
        assert not any(
            x in text
            for x in ("ja-dict-00001", "영어 기초 어휘", "사전 검색", "영어 필수 숙어")
        )
print("Build and precache checks passed", len(precache))
