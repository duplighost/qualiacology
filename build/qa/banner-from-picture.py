#!/usr/bin/env python3
"""A game's site pictures from one 16:9 picture: the 3:1 homepage banner, the 16:9 card and the link-preview cut.

The homepage's words stand on the left of the first banner, and a 16:9 picture cut down to 3:1 loses four tenths of
its height and puts whoever is on its left under the game's name. So the picture is kept whole, on the right of the
2160x720 banner, and the room is carried on to the left: the picture's own left side, turned over at the seam so it
joins exactly, blurred more the further it goes, and going out to the site's own dark.

  py -3 build/qa/banner-from-picture.py <picture> <slug> <yyyymmdd> [how many rows of the 63 the link preview loses come off the top, default 16]

writes assets/banners/<slug>-banner-v<date>.jpg, assets/games/<slug>-card-v<date>.jpg and assets/og/<slug>-og-v<date>.jpg.
Then, in site-data.json: point `image` and `banner` at them, `bannerFocus` 100 (narrower frames keep the picture, not
the dark), `bannerTallFocus` to taste (96 held DEEP HOUSE's), and `pageShot` "card" so the game's own page shows the
16:9 card beside the words. Point the page's og:image and twitter:image at the new cut, and run
`py -3 build/qa/catalog-art.py build --only=<slug>` and the preflight with --art.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
W, H = 2160, 720
INK = np.array([9, 9, 11], np.float32)  # the page's own dark


def banner(src):
    art = src.resize((round(H * 16 / 9), H), Image.LANCZOS)  # main() has checked it is 16:9
    a = np.asarray(art, np.float32)
    need = W - art.width
    if need <= 0:
        raise SystemExit("That picture is already 3:1 or wider: use it as the banner as it is.")
    if need > art.width:
        raise SystemExit("That picture is too narrow to carry on from.")
    ext = Image.fromarray(a[:, :need][:, ::-1].clip(0, 255).astype(np.uint8))
    levels = [np.asarray(ext.filter(ImageFilter.GaussianBlur(s)), np.float32) for s in (6, 18, 44, 90)]
    d = (need - 1 - np.arange(need, dtype=np.float32))[None, :, None]  # 0 at the seam
    out = levels[0]
    for i, edge in enumerate((40, 120, 260)):
        k = np.clip((d - edge * 0.5) / edge, 0, 1)
        out = out * (1 - k) + levels[i + 1] * k
    fall = np.exp(-d / 210.0)
    out = INK + (out - INK) * fall
    out += np.random.default_rng(4).normal(0, 1.1, out.shape).astype(np.float32) * (0.4 + 0.6 * fall)
    full = np.concatenate([out, a], 1)
    # a few pixels of the picture's own edge eased into it, so there is no line
    n = 28
    edge = np.asarray(art.crop((0, 0, n * 2, H)).filter(ImageFilter.GaussianBlur(5)), np.float32)[:, :n]
    k = np.linspace(1, 0, n, dtype=np.float32)[None, :, None] ** 1.5
    full[:, need:need + n] = full[:, need:need + n] * (1 - k) + edge * k
    return Image.fromarray(full.clip(0, 255).astype(np.uint8))


def main():
    if len(sys.argv) < 4:
        raise SystemExit(__doc__)
    picture, slug, date = sys.argv[1:4]
    top = int(sys.argv[4]) if len(sys.argv) > 4 else 16
    src = Image.open(picture).convert("RGB")
    if abs(src.width / src.height - 16 / 9) > 0.01:
        raise SystemExit(f"{src.width}x{src.height} is not 16:9.")
    save = dict(subsampling=0, optimize=True, progressive=True)
    banner(src).save(os.path.join(ROOT, "assets", "banners", f"{slug}-banner-v{date}.jpg"), quality=90, **save)
    rows = round(src.width * 9 / 16)
    src.crop((0, 0, src.width, min(rows, src.height))).resize((1280, 720), Image.LANCZOS).save(
        os.path.join(ROOT, "assets", "games", f"{slug}-card-v{date}.jpg"), quality=90, **save)
    rows = round(src.width * 630 / 1200)
    top = max(0, min(top, src.height - rows))
    src.crop((0, top, src.width, top + rows)).resize((1200, 630), Image.LANCZOS).save(
        os.path.join(ROOT, "assets", "og", f"{slug}-og-v{date}.jpg"), quality=88, **save)
    print(f"{slug}: banner, card and link preview written for v{date}")


if __name__ == "__main__":
    main()
