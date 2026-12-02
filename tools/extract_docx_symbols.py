"""Rebuild reference images from the Word document in ``data/``.

The document covers only part of the atlas: 12 of the 28 signs.  Every crop
below selects one drawing from a numbered strip, keeps the unit caption that
belongs to the drawing and drops the strip number underneath it.

Run from the project root:

    python tools/extract_docx_symbols.py

Requires Pillow and numpy.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "data" / "word" / "media"
OUT_DIR = ROOT / "assets" / "symbols"
SHAPES_DIR = ROOT / "assets" / "shapes"

# (symbol id, source image number, crop box in source pixels)
# Crop boxes are measured on the original PNGs and include the unit caption
# (for example "1/3 мсп"), but exclude the small strip number below the sign.
CROPS = [
    # The first strip also holds a second drawing; its arrow reaches into the
    # right edge of this crop, so that corner is masked out.
    ("02-battalion-cp", 1, (12, 8, 158, 127), (88, 98, 146, 119)),
    ("03-company-cp", 2, (1, 1, 72, 105)),
    ("04-observation-post", 3, (30, 51, 228, 121)),
    ("05-traffic-post", 4, (93, 30, 174, 113)),
    ("10-light-machine-gun", 6, (7, 23, 93, 73)),
    ("11-atgm-portable", 8, (12, 16, 95, 74)),
    ("12-ifv", 9, (8, 15, 118, 74)),
    ("13-tank", 11, (49, 11, 142, 69)),
    ("14-ambulance", 12, (264, 28, 365, 88)),
    ("16-at-gun", 13, (7, 11, 120, 59)),
    ("17-spg", 15, (2, 13, 144, 109)),
    ("22-zsu-radar", 17, (208, 21, 328, 94)),
]

# The grading code compares the drawing with the contour in ``assets/shapes``.
# Those files keep the geometry of the sign but drop the lettering: the unit
# caption next to the sign and the sample letter inside it.
SHAPE_OVERRIDES = {
    "02-battalion-cp": ("02-battalion-cp", 1, (12, 8, 90, 127), ("inside", 28, 56, 78, 119)),
    "04-observation-post": ("04-observation-post", 3, (30, 51, 110, 121)),
    "05-traffic-post": ("05-traffic-post", 4, (93, 30, 174, 113), (28, 24, 51, 57)),
}
SHAPE_CROPS = [SHAPE_OVERRIDES.get(entry[0], entry) for entry in CROPS]

# The source scans are soft and low resolution: alpha is stretched to solid
# ink, thresholded and feathered in refine_alpha, then scaled up with Lanczos.
ALPHA_FLOOR = 6
ALPHA_CEILING = 200
TARGET_SIZE = 420
MAX_SCALE = 4.5
PAD = 8


def ink_layer(image: Image.Image) -> Image.Image:
    arr = np.asarray(image.convert("RGB")).astype(np.int16)
    red, green, blue = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    is_red = (red - np.maximum(green, blue) > 18) & (red > 90)

    ink = (255 - np.minimum(np.minimum(red, green), blue)).astype(np.float32)
    alpha = (ink - ALPHA_FLOOR) * (255 / ALPHA_CEILING)
    alpha = np.clip(alpha, 0, 255)

    out = np.zeros((*alpha.shape, 4), dtype=np.uint8)
    out[:, :, 0] = np.where(is_red, 179, 25)
    out[:, :, 1] = np.where(is_red, 38, 24)
    out[:, :, 2] = np.where(is_red, 30, 20)
    out[:, :, 3] = alpha.astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def drop_specks(image: Image.Image, min_area: int = 14) -> Image.Image:
    arr = np.array(image)
    alpha = arr[:, :, 3]
    mask = alpha > 24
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


def drop_components_inside(image: Image.Image, area) -> Image.Image:
    """Remove whole glyph components that sit inside ``area``.

    Rectangular masking would cut through the flag next to the lettering, so
    only components fully enclosed by the box are dropped.
    """
    left, top, right, bottom = area
    arr = np.array(image)
    alpha = arr[:, :, 3]
    mask = alpha > 24
    height, width = mask.shape
    seen = np.zeros_like(mask)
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
            cy0 = min(point[0] for point in component)
            cx0 = min(point[1] for point in component)
            cy1 = max(point[0] for point in component)
            cx1 = max(point[1] for point in component)
            if left <= cx0 and top <= cy0 and cx1 < right and cy1 < bottom:
                for cy, cx in component:
                    alpha[cy, cx] = 0
    arr[:, :, 3] = alpha
    return Image.fromarray(arr, "RGBA")


def refine_alpha(image: Image.Image, threshold: int = 110) -> Image.Image:
    """Turn the soft scanned edge into a clean, feathered contour."""
    red, green, blue, alpha = image.split()
    values = np.array(alpha)
    values = np.where(values > threshold, 255, 0).astype(np.uint8)
    alpha = Image.fromarray(values, "L").filter(ImageFilter.GaussianBlur(0.6))
    peak = alpha.getextrema()[1]
    if peak:
        alpha = alpha.point(lambda value: min(255, round(value * 255 / peak)))
    return Image.merge("RGBA", (red, green, blue, alpha))


def trim_and_pad(image: Image.Image) -> Image.Image:
    bbox = image.getbbox()
    if bbox is None:
        raise ValueError("Empty crop")
    left, top, right, bottom = bbox
    cropped = image.crop((max(0, left - PAD), max(0, top - PAD),
                          min(image.width, right + PAD), min(image.height, bottom + PAD)))
    canvas = Image.new("RGBA", cropped.size, (0, 0, 0, 0))
    canvas.alpha_composite(cropped)
    return canvas


def fit(image: Image.Image) -> Image.Image:
    scale = min(TARGET_SIZE / image.width, TARGET_SIZE / image.height, MAX_SCALE)
    if scale <= 1:
        return image
    size = (round(image.width * scale), round(image.height * scale))
    return image.resize(size, Image.Resampling.LANCZOS)


def render(entry) -> Image.Image:
    _, number, box = entry[:3]
    mask = entry[3] if len(entry) > 3 else None
    source = Image.open(MEDIA / f"image{number}.png")
    crop = ink_layer(source.crop(box))
    if mask and mask[0] == "inside":
        crop = drop_components_inside(crop, mask[1:])
    elif mask:
        crop = crop.copy()
        pixels = crop.load()
        for y in range(mask[1], mask[3]):
            for x in range(mask[0], mask[2]):
                pixels[x, y] = (0, 0, 0, 0)
    return fit(trim_and_pad(refine_alpha(drop_specks(crop))))


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SHAPES_DIR.mkdir(parents=True, exist_ok=True)
    for target, entries in ((OUT_DIR, CROPS), (SHAPES_DIR, SHAPE_CROPS)):
        for entry in entries:
            symbol_id = entry[0]
            symbol = render(entry)
            output = target / f"{symbol_id}.png"
            symbol.save(output, optimize=True)
            print(f"{symbol_id:24} {symbol.width:>4}x{symbol.height:<4} {output.stat().st_size // 1024:>4} KB")


if __name__ == "__main__":
    main()
