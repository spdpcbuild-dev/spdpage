"""Generate a deterministic, private-to-prep gallery inventory for future site integration.

Every listed image must exist in its original capture manifest. Earlier revisions remain
available but are not described as live measurements. No deployment or network calls.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
GALLERY = ROOT / "docs/gallery-prep"
PATTERN = re.compile(r"^(?P<widget>[a-z0-9._-]+)-(?P<language>en|pl)-(?P<scheme>dark|light)\.webp$")


def variant(folder, capture):
    if capture.get("upstream"):
        return "homepage", "compact"
    if capture.get("settings_widget") or "editor" in folder.name:
        return "spdpage", "editor"
    if capture.get("mobile_widget") or folder.name.startswith("mobile-"):
        return "spdpage", "mobile-compact" if capture.get("compact") or folder.name.endswith("-compact") else "mobile"
    if capture.get("compact") or capture.get("compact_only") or folder.name.endswith("-compact"):
        return "spdpage", "compact"
    return "spdpage", "expanded"


def priority(entry):
    path = entry["path"]
    # Later batches supersede earlier fixtures for the same display variant.
    # A narrowly re-rendered correction takes priority over its original batch.
    folder = Path(path).parents[1].name
    hotfix = 2 if "hotfix" in folder else 1 if "qbittorrent-be301e3/" in path else 0
    return (folder[:10], hotfix, folder, path)


def build():
    images = []
    for path in sorted(GALLERY.rglob("capture.json")):
        capture = json.loads(path.read_text())
        if capture.get("unknown") or capture.get("errors"):
            raise ValueError(f"Unverified capture: {path.relative_to(ROOT)}")
        platform, view = variant(path.parent, capture)
        for record in capture["captures"]:
            name = record["file"]
            match = PATTERN.fullmatch(name)
            if not match:
                raise ValueError(f"Unexpected image name: {name}")
            file = path.parent / name
            if not file.is_file():
                raise FileNotFoundError(file)
            row = {
                **match.groupdict(),
                "platform": platform,
                "view": view,
                "path": file.relative_to(ROOT).as_posix(),
                "capture": path.relative_to(ROOT).as_posix(),
                "size": record["size"],
                "sha256": hashlib.sha256(file.read_bytes()).hexdigest(),
                "source": capture.get("source"),
                "fixture": True,
            }
            images.append(row)
    listed = [entry["path"] for entry in images]
    actual = sorted(path.relative_to(ROOT).as_posix() for path in GALLERY.rglob("*.webp"))
    if sorted(listed) != actual:
        raise ValueError("Gallery images/capture manifest mismatch")
    # Keep one recommended capture for each key. This is a draft index,
    # not a promise that an earlier-revision capture is release-ready.
    latest = {}
    for entry in sorted(images, key=priority):
        key = "/".join(entry[k] for k in ("widget", "platform", "view", "language", "scheme"))
        latest[key] = entry["path"]
    return {
        "schema": 1,
        "fixture_only": True,
        "publication": "prepared_not_published",
        "image_count": len(images),
        "widget_count": len({e["widget"] for e in images}),
        "preferred_variant_count": len(latest),
        "preferred": dict(sorted(latest.items())),
        "images": sorted(images, key=lambda e: e["path"]),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = GALLERY / "index.json"
    index = build()
    body = json.dumps(index, ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.check:
        assert output.read_text() == body, "Gallery inventory differs; regenerate it"
    else:
        output.write_text(body)
    print(f"{index['image_count']} fixture captures, {index['widget_count']} widget types, {index['preferred_variant_count']} unique variants")
