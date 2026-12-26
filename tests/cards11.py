"""Scan complete source rows in a local build. --baseline is for the CP10 build only."""

import csv, hashlib, sys
from pathlib import Path

baseline = "--baseline" in sys.argv
dist = Path("dist")
sw = (dist / "sw.js").read_text()
assets = {
    p: p.read_bytes()
    for p in dist.rglob("*")
    if p.is_file() and p.suffix in {".js", ".html", ".dict", ".tsv"}
}
stats = []
for folder, count, commit in [
    ("src/decks/data", 400, "961c482"),
    ("../audit/private/library", 1582, "be523b2"),
]:
    if not Path(folder).exists():
        print("Not scanned:", folder)
        continue
    total = 0
    for file in sorted(Path(folder).glob("*.txt")):
        rows = [row for row in file.read_bytes().splitlines() if row]
        total += len(rows)
        # Raw Vite text imports preserve pipes. Restrict the expensive row scan to possible containers.
        matches = [
            p
            for p, buf in assets.items()
            if buf.count(b"|") >= 3 and any(row in buf for row in rows)
        ]
        hits = sum(any(row in assets[p] for p in matches) for row in rows)
        assert hits == (len(rows) if baseline and count == 400 else 0), (file, hits)
        stats.append(
            [
                commit,
                file.name,
                len(rows),
                hashlib.sha256(file.read_bytes()).hexdigest(),
                hits,
                sum("/" + p.relative_to(dist).as_posix() in sw for p in matches),
            ]
        )
    assert total == count, total
    print(commit, total, "rows checked")
if baseline:
    with Path("audit/cards11.csv").open("w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(
            [
                "introduced",
                "file",
                "rows",
                "localSHA256",
                "cp10RawRows",
                "cp10PrecachedChunks",
            ]
        )
        w.writerows(stats)
else:
    assert not any(
        p.stem.startswith(("ja-n", "en-basic", "en-toeic", "en-daily")) for p in assets
    )
