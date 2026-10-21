"""Create contact sheets for visual review of the 60 sign photographs."""

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent
signs = json.loads((root / "signs.json").read_text(encoding="utf-8"))
photos = root / "generated" / "signs-preview"
out = root / "generated"
font = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 17)

for batch in range(6):
    page = Image.new("RGB", (1100, 665), "#f0f2f6")
    draw = ImageDraw.Draw(page)
    for slot, sign in enumerate(signs[batch * 10 : batch * 10 + 10]):
        x = (slot % 5) * 220
        y = (slot // 5) * 332
        with Image.open(photos / f"{sign['id']}.jpg") as photo:
            thumbnail = photo.convert("RGB").resize((210, 280))
        page.paste(thumbnail, (x + 5, y + 5))
        draw.text((x + 8, y + 291), sign["id"], font=font, fill="#101820")
    page.save(out / f"contact-{batch + 1}.jpg", quality=88)
