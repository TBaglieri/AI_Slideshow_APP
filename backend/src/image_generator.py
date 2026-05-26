from PIL import Image, ImageDraw
from pathlib import Path


def create_placeholder(text, filename):
    Path("outputs/images").mkdir(parents=True, exist_ok=True)

    img = Image.new("RGB", (1080, 1920), (35, 35, 35))
    draw = ImageDraw.Draw(img)

    draw.text(
        (80, 850),
        text[:120],
        fill=(255, 255, 255)
    )

    img.save(f"outputs/images/{filename}")