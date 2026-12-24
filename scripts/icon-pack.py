"""Build the bundled icon pack from a checkout of homarr-labs/dashboard-icons.

usage: python3 scripts/icon-pack.py path/to/dashboard-icons   (needs Pillow and numpy)

Every icon is stored twice: in its own colours, and as a one-colour mask that a theme can tint.
The mask keeps the drawing readable by turning brightness into opacity.
"""
import io, json, pathlib, sys
from multiprocessing import Pool

import numpy as np
from PIL import Image

SIZE = 128
OUT = pathlib.Path(__file__).parent.parent


def webp(image, **options):
    data = io.BytesIO()
    image.save(data, "WEBP", method=3, **options)
    return data.getvalue()


def convert(path):
    image = Image.open(path).convert("RGBA")
    box = image.getchannel("A").getbbox()
    if not box:
        return None
    colour = image.copy()
    colour.thumbnail((SIZE, SIZE), Image.LANCZOS)
    cropped = image.crop(box)
    cropped.thumbnail((SIZE, SIZE), Image.LANCZOS)
    pixels = np.asarray(cropped, dtype=np.float32) / 255
    alpha = pixels[..., 3]
    light = pixels[..., :3] @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    seen = light[alpha > 0.6]
    low, high = np.percentile(seen, [4, 96]) if seen.size else (0, 0)
    tone = np.ones_like(light) if high - low < 0.12 else np.clip((light - low) / (high - low), 0, 1) * 0.72 + 0.28
    square = Image.new("L", (SIZE, SIZE))
    mask = Image.fromarray((alpha * tone * 255 + 0.5).astype(np.uint8))
    square.paste(mask, ((SIZE - mask.width) // 2, (SIZE - mask.height) // 2))
    shape = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
    shape.putalpha(square)
    return path.stem.lower(), webp(colour, quality=84), webp(shape, quality=60, alpha_quality=70)


if __name__ == "__main__":
    files = sorted((pathlib.Path(sys.argv[1]) / "webp").glob("*.webp"))
    index, offset = {}, 0
    target = OUT / "public" / "spdpage" / "icons"
    target.mkdir(parents=True, exist_ok=True)
    with Pool() as pool, open(target / "pack.bin", "wb") as pack:
        for result in pool.imap(convert, files, chunksize=20):
            if not result or result[0] in index:
                continue
            name, colour, mask = result
            pack.write(colour + mask)
            index[name] = [offset, len(colour), len(mask)]
            offset += len(colour) + len(mask)
    (target / "index.json").write_text(json.dumps(index, separators=(",", ":")) + "\n")
    names = json.dumps(" ".join(index), ensure_ascii=False)
    (OUT / "src" / "spdpage" / "icon-names.json").write_text(names + "\n")
    print(len(index), "icons,", offset, "bytes")
