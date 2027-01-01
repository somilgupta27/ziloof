#!/usr/bin/env python3
"""Cut the 2x2 spice picture into the four Challenge #02 images.
Usage: python3 tools/prepare_challenge_images.py "Four Walnut Bowls of Whole Spices.png"
Quadrants: top left cumin, top right coriander, bottom left cloves, bottom right mustard. Needs Pillow."""
import pathlib, sys
from PIL import Image

out = pathlib.Path(__file__).resolve().parent.parent / "assets/challenges/odd-ingredient-01"
out.mkdir(parents=True, exist_ok=True)
img = Image.open(sys.argv[1]).convert("RGB")
w, h = img.width // 2, img.height // 2
for name, x, y in (("cumin", 0, 0), ("coriander", 1, 0), ("cloves", 0, 1), ("mustard", 1, 1)):
    tile = img.crop((x * w, y * h, (x + 1) * w, (y + 1) * h))
    tile.thumbnail((640, 640))
    tile.save(out / f"{name}.webp", "WEBP", quality=84, method=6)
whole = img.copy()
whole.thumbnail((800, 800))
whole.save(out / "all-four.webp", "WEBP", quality=82, method=6)
print("Written to", out)
