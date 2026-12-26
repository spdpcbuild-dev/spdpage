"""Make icons readable on dark and on light pages: python3 scripts/icon-contrast.py   (run after icon-pack.py)

Looks for parts of an icon that would vanish on the page: a black drawing, or only the dark letters under a logo.
A drawn "-light" or "-dark" variant of the pack is used when there is one. Otherwise a variant is made here, with just
those parts repainted, and added to the pack as "name.on-dark" or "name.on-light". src/spdpage/icon-contrast.json says
which one to show where; an empty text asks for a thin edge around the icon.
"""
import io, json, pathlib
from multiprocessing import Pool

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).parent.parent
PACK = ROOT / "public" / "spdpage" / "icons"
OUT = ROOT / "src" / "spdpage"
WEIGHTS = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
PAGES = {"dark": "light", "light": "dark"}  # the page, and the end of the name of a drawing meant for it
AROUND = np.ones((3, 3), dtype=bool)


def brightness(colour):
    return np.where(colour <= 0.04045, colour / 12.92, ((colour + 0.055) / 1.055) ** 2.4) @ WEIGHTS


def lost(pixels, page):
    """The parts that cannot be told from the page, as a mask, and their share of the icon."""
    opaque = pixels[..., 3] > 0.35
    light = brightness(pixels[..., :3])
    faint = opaque & ((light < 0.055) if page == "dark" else (light > 0.72))
    parts, amount = ndimage.label(faint, AROUND)
    outside = ndimage.binary_dilation(np.pad(~opaque, 1, constant_values=True), AROUND)[1:-1, 1:-1]
    seen = max(1, int(opaque.sum()))
    mask = np.zeros_like(opaque)
    letters = []
    for number in range(1, amount + 1):
        part = parts == number
        size = int(part.sum())
        if size < 12 or not (part & outside).any():
            continue  # surrounded by a colour of the icon itself
        inside = ndimage.binary_fill_holes(part) & opaque & ~part
        if inside.sum() > 0.04 * size:
            continue  # the ground of a drawing, which is readable on it
        rim = ndimage.binary_dilation(part, AROUND, iterations=3) & ~part
        beside = ndimage.binary_dilation(part, AROUND, iterations=4) & ~ndimage.binary_dilation(part, AROUND, iterations=2)
        share = (beside & opaque & ~faint).sum() / max(1, (rim & ~faint).sum() / 3 * 2)
        if share > 0.25:  # a colour of the icon beside it shows where it is
            if share < 0.7:
                letters.append(part)
            continue
        mask |= part
    # A letter that touches a coloured one still belongs to its word.
    for part in letters:
        if part.sum() < mask.sum() / 3:
            mask = mask | part
    return mask, float(mask.sum()) / seen


def repaint(pixels, mask, page):
    """Turns black into near white (or white into dark), and moves dark colours just far enough to be seen."""
    colour = pixels[..., :3]
    # Half-transparent rims of the same parts belong to them.
    near = ndimage.binary_dilation(mask, AROUND, iterations=2) & (pixels[..., 3] > 0)
    light = brightness(colour)
    faint = (light < 0.12) if page == "dark" else (light > 0.55)
    weight = ndimage.gaussian_filter((mask | (near & faint)).astype(np.float32), 0.6)
    weight = np.where(mask | (near & faint), np.maximum(weight, 0.85), weight * (near & faint))[..., None]
    chroma = (colour.max(-1) - colour.min(-1))[..., None]
    grey = colour.mean(-1, keepdims=True)
    if page == "dark":
        plain = 0.95 - 0.5 * grey
        tinted = colour / np.maximum(colour.max(-1, keepdims=True), 0.02)
        tinted = tinted + (1 - tinted) * 0.45
    else:
        plain = 0.22 + 0.5 * (1 - grey)
        tinted = colour * 0.62
    mix = np.clip((chroma - 0.1) / 0.15, 0, 1)
    result = pixels.copy()
    result[..., :3] = np.clip(colour * (1 - weight) + (plain * (1 - mix) + tinted * mix) * weight, 0, 1)
    return result


def open_icon(data):
    return np.asarray(Image.open(io.BytesIO(data)).convert("RGBA"), dtype=np.float32) / 255


def judge(item):
    name, data, variants = item
    pixels = open_icon(data)
    result = {}
    opaque = pixels[..., 3] > 0.5
    light = pixels[..., :3][opaque] @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    linear = brightness(pixels[..., :3])[opaque]
    for page in PAGES:
        mask, share = lost(pixels, page)
        # Nearly all of it is black (or white), and what is not is too little to be seen by.
        blind = light.size and (((linear < 0.055).mean() > 0.5 and (linear > 0.4).mean() < 0.1) if page == "dark"
                                else ((linear > 0.72).mean() > 0.7 and (linear < 0.4).mean() < 0.06))
        if blind and variants[page]:
            result[page] = f"{name}-{PAGES[page]}"
            continue
        if share >= 0.025:
            drawn = variants[page]
            if drawn and share >= 0.25 and lost(open_icon(drawn), page)[1] < share / 3:
                result[page] = f"{name}-{PAGES[page]}"
                continue
            image = Image.fromarray((repaint(pixels, mask, page) * 255 + 0.5).astype(np.uint8))
            output = io.BytesIO()
            image.save(output, "WEBP", method=4, quality=86)
            result[page] = output.getvalue()
        elif light.size and ((light < 0.2).mean() >= 0.7 if page == "dark" else (light > 0.88).mean() >= 0.8):
            # Readable by itself, but on a ground as dark (or as light) as the page.
            if page == "light" or (light > 0.4).mean() <= 0.08:
                result[page] = f"{name}-{PAGES[page]}" if variants[page] else ""
            else:
                result[page] = ""
    return name, result


if __name__ == "__main__":
    index = json.loads((PACK / "index.json").read_text())
    index = {name: place for name, place in index.items() if ".on-" not in name}
    end = max(offset + colour + mask for offset, colour, mask in index.values())
    pack = (PACK / "pack.bin").read_bytes()[:end]
    names = set(json.loads((OUT / "icon-names.json").read_text()).split(" "))
    read = lambda name: pack[index[name][0] : index[name][0] + index[name][1]] if name in index else None
    work = [
        (name, read(name), {page: read(f"{name}-{ending}") for page, ending in PAGES.items()})
        for name in sorted(names)
        if name in index and not name.endswith(("-light", "-dark"))
    ]
    result, made = {page: {} for page in PAGES}, 0
    with Pool() as pool, open(PACK / "pack.bin", "wb") as target:
        target.write(pack)
        for name, pages in pool.imap(judge, work, 40):
            for page, value in pages.items():
                if isinstance(value, bytes):
                    index[f"{name}.on-{page}"] = [end, len(value), 0]
                    target.write(value)
                    end += len(value)
                    value, made = f"{name}.on-{page}", made + 1
                result[page][name] = value
    (PACK / "index.json").write_text(json.dumps(index, separators=(",", ":")) + "\n")
    (OUT / "icon-contrast.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print({page: len(items) for page, items in result.items()}, "made here:", made, "pack:", end)
