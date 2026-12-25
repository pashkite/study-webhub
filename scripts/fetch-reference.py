"""Download immutable comparison snapshots outside the repository."""

from pathlib import Path
import hashlib, json, urllib.request

folder = Path("../audit/private/up")
folder.mkdir(parents=True, exist_ok=True)
for repo, rev, paths in [
    (
        "open-dict-data/ipa-dict",
        "972cd67dd5f96bc5660e28070cde26e3928abcd7",
        ["data/en_US.txt", "README.md", "LICENSE"],
    ),
    (
        "garfieldnate/kengdic",
        "793de2369c9a98b944154eb4695d26854d2de59b",
        ["kengdic.tsv", "README.md"],
    ),
]:
    tree = json.load(
        urllib.request.urlopen(
            f"https://api.github.com/repos/{repo}/git/trees/{rev}?recursive=1"
        )
    )
    for path in paths:
        raw = urllib.request.urlopen(
            f"https://raw.githubusercontent.com/{repo}/{rev}/{path}"
        ).read()
        assert hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest() == next(
            x["sha"] for x in tree["tree"] if x["path"] == path
        )
        (folder / (repo.split("/")[1] + "-" + Path(path).name)).write_bytes(raw)
for name, filename, digest in [
    (
        "kanjidic2-en",
        "up/k.zip",
        "5017ea93c0f911ad5b7b4b143d3415973aad5b87eb3af09700a78d43197e2c9c",
    ),
    (
        "jmdict-eng-common",
        "j.zip",
        "74edd55f6802bdec2d32c54b780746399fcfbac75881cb7f9c24725b79c5cca0",
    ),
]:
    tag = "3.6.2%2B20261221203755"
    raw = urllib.request.urlopen(
        f"https://github.com/scriptin/jmdict-simplified/releases/download/{tag}/{name}-{tag}.json.zip"
    ).read()
    assert hashlib.sha256(raw).hexdigest() == digest
    (folder.parent / filename).write_bytes(raw)
