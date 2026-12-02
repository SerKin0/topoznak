from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / "pdf-pages" / "hi600"
OUT_DIR = ROOT / "assets" / "symbols"
OUT_DIR.mkdir(parents=True, exist_ok=True)

PAGE_NAMES = {
    1: "page-01.png",
    2: "page-02.png",
    3: "page-03.png",
    4: "page-04.png",
}
PREVIEW_W, PREVIEW_H = 910, 1287

# Boxes are measured on the 110 dpi page previews. Numbers under the drawings
# are intentionally left outside the crop.
SYMBOLS = [
    ("01-hq-regiment", 1, (126, 264, 232, 342)),
    ("02-battalion-cp", 1, (145, 375, 207, 440)),
    ("03-company-cp", 1, (145, 480, 232, 546)),
    ("04-observation-post", 1, (143, 630, 265, 686)),
    ("05-traffic-post", 1, (126, 816, 192, 870)),
    ("06-field-node", 1, (128, 906, 190, 964)),
    ("07-radio-receiver", 1, (150, 1008, 232, 1070)),
    ("08-portable-radio", 2, (188, 94, 258, 174)),
    ("09-radio-net", 2, (130, 338, 340, 420)),
    ("10-light-machine-gun", 2, (128, 616, 200, 648)),
    ("11-atgm-portable", 2, (144, 786, 220, 830)),
    ("12-ifv", 2, (130, 988, 202, 1025)),
    ("13-tank", 3, (150, 90, 247, 135)),
    ("14-ambulance", 3, (315, 249, 375, 277)),
    ("15-tank-tractor", 3, (145, 400, 258, 438)),
    ("16-at-gun", 3, (140, 544, 215, 569)),
    ("17-spg", 3, (130, 824, 240, 870)),
    ("18-mlrs", 3, (135, 905, 200, 943)),
    ("19-mortar", 3, (130, 1014, 210, 1068)),
    ("20-self-propelled-mortar", 3, (130, 1126, 220, 1170)),
    ("21-bm-zrk", 4, (130, 493, 200, 527)),
    ("22-zsu-radar", 4, (240, 303, 332, 348)),
    ("23-zprk", 4, (130, 404, 220, 449)),
    ("24-attack-helicopter", 4, (176, 660, 232, 736)),
    ("25-bridge-layer", 4, (128, 790, 265, 838)),
    ("26-amphibious-carrier", 4, (130, 872, 215, 912)),
    ("27-pontoon-park", 4, (126, 1016, 210, 1053)),
    ("28-wheeled-engineering", 4, (128, 1097, 205, 1131)),
]


def ink_layer(image: Image.Image) -> Image.Image:
    arr = np.asarray(image.convert("RGB")).astype(np.int16)
    red, green, blue = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    mx = np.maximum(np.maximum(red, green), blue)
    mn = np.minimum(np.minimum(red, green), blue)
    is_red = (red - np.maximum(green, blue) > 18) & (red > 90)

    alpha = np.where(is_red, 255 - np.minimum(green, blue), 255 - mx)
    alpha = np.clip(alpha - 3, 0, 255).astype(np.uint8)
    alpha[alpha < 11] = 0

    out = np.zeros((*alpha.shape, 4), dtype=np.uint8)
    out[:, :, 0] = np.where(is_red, 179, 25)
    out[:, :, 1] = np.where(is_red, 38, 24)
    out[:, :, 2] = np.where(is_red, 30, 20)
    out[:, :, 3] = alpha
    return Image.fromarray(out, "RGBA")


def remove_specks(image: Image.Image, min_area: int = 12) -> Image.Image:
    arr = np.array(image)
    alpha = arr[:, :, 3]
    mask = alpha > 18
    height, width = mask.shape
    seen = np.zeros_like(mask)
    keep = np.zeros_like(mask)
    for y in range(height):
        for x in range(width):
            if not mask[y, x] or seen[y, x]:
                continue
            stack = [(y, x)]
            seen[y, x] = True
            component = []
            while stack:
                cy, cx = stack.pop()
                component.append((cy, cx))
                for ny in (cy - 1, cy, cy + 1):
                    for nx in (cx - 1, cx, cx + 1):
                        if 0 <= ny < height and 0 <= nx < width and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            stack.append((ny, nx))
            if len(component) >= min_area:
                for cy, cx in component:
                    keep[cy, cx] = True
    arr[:, :, 3] = np.where(keep, alpha, 0)
    return Image.fromarray(arr, "RGBA")


def trim_and_pad(image: Image.Image, pad: int = 16) -> Image.Image:
    image = remove_specks(image)
    bbox = image.getbbox()
    if bbox is None:
        raise ValueError("Empty symbol crop")
    left, top, right, bottom = bbox
    cropped = image.crop((max(0, left - pad), max(0, top - pad),
                          min(image.width, right + pad), min(image.height, bottom + pad)))
    canvas = Image.new("RGBA", (cropped.width, cropped.height), (0, 0, 0, 0))
    canvas.alpha_composite(cropped)
    return canvas


def fit(image: Image.Image, limit: int = 900) -> Image.Image:
    ratio = min(limit / image.width, limit / image.height, 1)
    if ratio == 1:
        return image
    size = (round(image.width * ratio), round(image.height * ratio))
    return image.resize(size, Image.Resampling.LANCZOS)


def main() -> None:
    pages = {}
    for page, name in PAGE_NAMES.items():
        image = Image.open(SOURCE_DIR / name)
        pages[page] = image

    made = []
    for symbol_id, page, box in SYMBOLS:
        print("extracting", symbol_id)
        source = pages[page]
        scale_x = source.width / PREVIEW_W
        scale_y = source.height / PREVIEW_H
        left, top, right, bottom = box
        crop = source.crop((
            round(left * scale_x),
            round(top * scale_y),
            round(right * scale_x),
            round(bottom * scale_y),
        ))
        symbol = trim_and_pad(ink_layer(crop))
        symbol = fit(symbol)
        output = OUT_DIR / f"{symbol_id}.png"
        symbol.save(output, optimize=True)
        made.append((symbol_id, output, symbol.size))

    for symbol_id, output, size in made:
        print(f"{symbol_id:28} {size[0]:>4}x{size[1]:<4} {output.stat().st_size // 1024:>4} KB")

    thumb_w, thumb_h = 240, 210
    cols = 4
    rows = (len(made) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * thumb_w, rows * (thumb_h + 30)), "#f3efe6")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=14)
    for index, (symbol_id, output, _) in enumerate(made):
        row, col = divmod(index, cols)
        x = col * thumb_w
        y = row * (thumb_h + 30)
        image = Image.open(output).convert("RGBA")
        image.thumbnail((thumb_w - 24, thumb_h - 24), Image.Resampling.LANCZOS)
        sheet.paste(image, (x + (thumb_w - image.width) // 2, y + (thumb_h - image.height) // 2), image)
        draw.text((x + 10, y + thumb_h + 4), symbol_id, fill="#25231f", font=font)
        draw.rectangle([x + 1, y + 1, x + thumb_w - 2, y + thumb_h + 26], outline="#cbc4b5")
    sheet.save(ROOT / "pdf-pages" / "symbol-contact-sheet.png")


if __name__ == "__main__":
    main()
