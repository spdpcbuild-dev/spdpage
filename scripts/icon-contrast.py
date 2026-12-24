"""List icons that vanish on a dark or a light page, with the variant to show there.

usage: python3 scripts/icon-contrast.py path/to/dashboard-icons   (run after icon-pack.py)
An empty variant means: there is none, draw a thin edge around the icon.
"""
import json, pathlib, sys
from multiprocessing import Pool

import numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).parent.parent / "src" / "spdpage"


def tone(path):
    image = Image.open(path).convert("RGBA").resize((48, 48))
    pixels = np.asarray(image, dtype=np.float32) / 255
    seen = pixels[..., 3] > 0.5
    if not seen.any():
        return path.stem.lower(), 0, 0, 1
    light = (pixels[..., :3] @ np.array([0.299, 0.587, 0.114], dtype=np.float32))[seen]
    # An icon with its own bright or dark parts stays readable on both kinds of page.
    return path.stem.lower(), float((light < 0.2).mean()), float((light > 0.88).mean()), float((light > 0.4).mean())


if __name__ == "__main__":
    names = set(json.loads((OUT / "icon-names.json").read_text()).split(" "))
    with Pool() as pool:
        tones = [item for item in pool.imap(tone, sorted((pathlib.Path(sys.argv[1]) / "webp").glob("*.webp")), 50)]
    result = {"dark": {}, "light": {}}
    for name, dark, light, bright in tones:
        if name not in names or name.endswith(("-light", "-dark")):
            continue
        for page, share, limit in (("dark", dark, 0.7), ("light", light, 0.8)):
            if share >= limit:
                # "-light" is the light-coloured drawing, meant for dark pages.
                variant = f"{name}-{'light' if page == 'dark' else 'dark'}"
                if page == "dark" and bright > 0.08 and variant in names:
                    continue  # its own bright part is enough, and the variant may look different
                result[page][name] = variant if variant in names else ""
    (OUT / "icon-contrast.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print({page: len(items) for page, items in result.items()})
    print({name: result["dark"].get(name) for name in ("github", "mikrotik", "portainer", "plex", "sonarr", "radarr", "homarr")})
