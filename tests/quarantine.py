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
dictionary = [path for path in precache if "/verified-" in path]
assert len(dictionary) == 1
chunk = (dist / dictionary[0].lstrip("/")).read_text()
assert "CD player" in chunk and "travel; trip; journey" in chunk
assert "다홍색, 레이크" not in chunk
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
