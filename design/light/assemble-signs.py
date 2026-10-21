"""Merge AI-lettered sign surfaces into the original sign photographs.

The polygons in generated/sign-areas.json bound only the physical signboard.
The rest of each photograph comes from generated/signs-blank unchanged.
Run without arguments to create previews, or with --apply to update app assets.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "generated"
AREAS = json.loads((ASSETS / "sign-areas.json").read_text(encoding="utf-8"))
DEST = ASSETS / ("signs" if "--apply" in sys.argv else "signs-preview")


def composite_sign(sign_id: str, points: list[list[int]]) -> None:
    original_path = ASSETS / "signs-blank" / f"{sign_id}.jpg"
    edit_path = ASSETS / "sign-edits" / f"{sign_id}.png"
    if not original_path.is_file() or not edit_path.is_file():
        raise FileNotFoundError(f"Missing original or generated edit: {sign_id}")

    with Image.open(original_path) as source, Image.open(edit_path) as generated:
        original = source.convert("RGB")
        edited = generated.convert("RGB").resize(original.size, Image.Resampling.LANCZOS)

    # Inset the generated area slightly to leave the original sign frame intact.
    cx = sum(x for x, _ in points) / len(points)
    cy = sum(y for _, y in points) / len(points)
    inset = []
    for x, y in points:
        dx, dy = cx - x, cy - y
        distance = (dx * dx + dy * dy) ** 0.5 or 1
        inset.append((round(x + dx * 3 / distance), round(y + dy * 3 / distance)))

    mask = Image.new("L", original.size)
    ImageDraw.Draw(mask).polygon(inset, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.5))
    result = Image.composite(edited, original, mask)
    result.save(DEST / f"{sign_id}.jpg", quality=94, subsampling=0)


def main() -> None:
    DEST.mkdir(parents=True, exist_ok=True)
    for sign_id, points in AREAS.items():
        composite_sign(sign_id, points)
    print(f"Wrote {len(AREAS)} signs to {DEST}")


if __name__ == "__main__":
    main()
