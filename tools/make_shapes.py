from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / "assets" / "symbols"
OUT_DIR = ROOT / "assets" / "shapes"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Components whose bounding boxes sit fully inside these areas are sample
# lettering, not part of the symbol outline.
TEXT_AREAS = {
    "01-hq-regiment": [(70, 45, 480, 265), (80, 285, 500, 412)],
    "02-battalion-cp": [(0, 195, 338, 301)],
    "03-company-cp": [(155, 215, 384, 356)],
    "04-observation-post": [(15, 85, 105, 185), (195, 115, 482, 262)],
    "05-traffic-post": [(100, 90, 195, 210)],
    "07-radio-receiver": [(0, 215, 175, 327)],
    "27-pontoon-park": [(115, 30, 365, 165)],
    "28-wheeled-engineering": [(75, 35, 325, 155)],
}

MANUAL_BLANKS = {
    "04-observation-post": [],
}

# These signs are rebuilt from the Word document together with their shapes by
# tools/extract_docx_symbols.py. Running this script must not overwrite them.
DOC_SOURCED = {
    "02-battalion-cp",
    "03-company-cp",
    "04-observation-post",
    "05-traffic-post",
    "10-light-machine-gun",
    "11-atgm-portable",
    "12-ifv",
    "13-tank",
    "14-ambulance",
    "16-at-gun",
    "17-spg",
    "22-zsu-radar",
}


def component_boxes(mask: np.ndarray):
    height, width = mask.shape
    seen = np.zeros_like(mask, dtype=bool)

    for y in range(height):
        for x in range(width):
            if not mask[y, x] or seen[y, x]:
                continue

            queue = deque([(y, x)])
            seen[y, x] = True
            points = []
            while queue:
                cy, cx = queue.popleft()
                points.append((cy, cx))
                for ny in (cy - 1, cy, cy + 1):
                    for nx in (cx - 1, cx, cx + 1):
                        if 0 <= ny < height and 0 <= nx < width and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            queue.append((ny, nx))

            ys = [point[0] for point in points]
            xs = [point[1] for point in points]
            yield (min(xs), min(ys), max(xs) + 1, max(ys) + 1), points


def remove_text(image: Image.Image, areas, blanks) -> Image.Image:
    alpha = np.array(image.getchannel("A"))
    mask = alpha > 18

    for (left, top, right, bottom), points in component_boxes(mask):
        inside = any(
            left >= area_left and top >= area_top and right <= area_right and bottom <= area_bottom
            for area_left, area_top, area_right, area_bottom in areas
        )
        if inside:
            for y, x in points:
                alpha[y, x] = 0

    for left, top, right, bottom in blanks:
        alpha[top:bottom, left:right] = 0

    image.putalpha(Image.fromarray(alpha))
    return image


def main() -> None:
    for source in sorted(SOURCE_DIR.glob("*.png")):
        if source.stem in DOC_SOURCED:
            print(f"{source.name:30} skipped, rebuilt from data/")
            continue
        image = Image.open(source).convert("RGBA")
        if source.stem in TEXT_AREAS:
            image = remove_text(image, TEXT_AREAS[source.stem], MANUAL_BLANKS.get(source.stem, []))

        image.save(OUT_DIR / source.name, optimize=True)
        print(f"{source.name:30} {image.size[0]}x{image.size[1]}")


if __name__ == "__main__":
    main()
