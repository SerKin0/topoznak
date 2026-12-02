from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:4173/"
SHOTS = Path(__file__).resolve().parent.parent / "screenshots"


def check(condition, message):
    if not condition:
        raise AssertionError(message)
    print(f"PASS: {message}")


def reset_app(page):
    page.goto(BASE, wait_until="networkidle")
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(250)


def assert_static(page, label):
    state = page.evaluate(
        """() => ({
            scrollHeight: document.documentElement.scrollHeight,
            innerHeight: window.innerHeight,
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
        })"""
    )
    check(state["scrollHeight"] <= state["innerHeight"] + 1, f"{label}: page has no vertical scroll")
    check(state["scrollWidth"] <= state["innerWidth"] + 1, f"{label}: page has no horizontal scroll")


def assert_targets(page, label):
    bad = page.evaluate(
        """() => {
            const nodes = [...document.querySelectorAll('button:not([disabled]), a[href], input[type="search"], input[type="range"]')];
            return nodes.flatMap((el) => {
                const style = getComputedStyle(el);
                const rect = el.getBoundingClientRect();
                const visible = style.display !== 'none'
                    && style.visibility !== 'hidden'
                    && rect.width > 0
                    && rect.height > 0
                    && rect.bottom > 0
                    && rect.top < window.innerHeight;
                if (!visible) return [];
                if (rect.height >= 43.5 && rect.width >= 43.5) return [];
                return [{ tag: el.tagName, id: el.id, text: el.textContent.trim().slice(0, 30), width: rect.width, height: rect.height }];
            });
        }"""
    )
    check(not bad, f"{label}: visible controls are at least 44px ({bad[:3]})")


def assert_full_titles(page, label):
    clipped = page.locator(".card-title").evaluate_all(
        """nodes => nodes.flatMap((el) => {
            const style = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return [];
            const clamped = style.webkitLineClamp !== 'none' || style.overflow === 'hidden';
            const horizontalOverflow = el.scrollWidth > el.clientWidth + 1;
            const image = el.closest('.atlas-card')?.querySelector('.card-figure img');
            const imageRect = image?.getBoundingClientRect();
            const overlapsImage = imageRect && imageRect.width > 0 && imageRect.height > 0
                && imageRect.bottom > rect.top + 1 && imageRect.top < rect.bottom - 1
                && imageRect.right > rect.left + 1 && imageRect.left < rect.right - 1;
            return clamped || horizontalOverflow || overlapsImage ? [el.textContent] : [];
        })"""
    )
    check(not clipped, f"{label}: card titles are fully visible ({clipped[:2]})")


def open_symbol(page, query, symbol_id):
    page.locator('.main-nav a[href="#atlas"]').click()
    page.wait_for_timeout(100)
    page.locator("#atlas-search").fill(query)
    page.wait_for_timeout(100)
    page.locator(f'.atlas-card [data-train-id="{symbol_id}"]').click()
    page.wait_for_timeout(200)


def draw_hq_shape(page):
    point = page.evaluate(
        """async () => {
            const symbol = SYMBOLS.find((item) => item.id === 'regiment-command-post');
            const image = new Image();
            image.src = TopoznakGrade.shapePath(symbol);
            await image.decode();
            const canvas = document.getElementById('drawing-canvas');
            const context = canvas.getContext('2d');
            const scale = Math.min(700 / image.width, 500 / image.height);
            const width = image.width * scale;
            const height = image.height * scale;
            const left = (canvas.width - width) / 2;
            const top = (canvas.height - height) / 2;
            context.drawImage(image, left, top, width, height);
            const rect = canvas.getBoundingClientRect();
            return {
                x: rect.left + ((left + 12) / canvas.width) * rect.width,
                y: rect.top + ((top + 12) / canvas.height) * rect.height,
            };
        }"""
    )
    page.mouse.click(point["x"], point["y"])


def draw_tank_shape(page, color, shape_id="tanks-general"):
    info = page.evaluate(
        """async ({ shapeId, color }) => {
            const symbol = SYMBOLS.find((item) => item.id === shapeId);
            const image = new Image();
            image.src = TopoznakGrade.shapePath(symbol);
            await image.decode();
            const canvas = document.getElementById('drawing-canvas');
            const context = canvas.getContext('2d');
            const scale = Math.min(700 / image.width, 500 / image.height);
            const width = image.width * scale;
            const height = image.height * scale;
            const left = (canvas.width - width) / 2;
            const top = (canvas.height - height) / 2;
            const off = document.createElement('canvas');
            off.width = image.width;
            off.height = image.height;
            const offContext = off.getContext('2d');
            offContext.drawImage(image, 0, 0);
            offContext.globalCompositeOperation = 'source-in';
            offContext.fillStyle = color === 'red' ? '#b3261e' : '#1b1b16';
            offContext.fillRect(0, 0, off.width, off.height);
            context.drawImage(off, left, top, width, height);
            const data = offContext.getImageData(0, 0, off.width, off.height).data;
            let px = 0;
            let py = 0;
            outer: for (let y = 0; y < off.height; y += 1) {
                for (let x = 0; x < off.width; x += 1) {
                    if (data[(y * off.width + x) * 4 + 3] > 160) {
                        px = x;
                        py = y;
                        break outer;
                    }
                }
            }
            const rect = canvas.getBoundingClientRect();
            return {
                x: rect.left + ((left + (px / off.width) * width) / canvas.width) * rect.width,
                y: rect.top + ((top + (py / off.height) * height) / canvas.height) * rect.height,
            };
        }""",
        {"shapeId": shape_id, "color": color},
    )
    page.mouse.click(info["x"], info["y"])


def draw_hand_diamond(page):
    box = page.locator("#drawing-canvas").bounding_box()
    cx = box["x"] + box["width"] * 0.5
    cy = box["y"] + box["height"] * 0.53
    half_w = box["width"] * 0.42
    half_h = box["height"] * 0.26
    page.mouse.move(cx - half_w, cy)
    page.mouse.down()
    page.mouse.move(cx, cy - half_h, steps=10)
    page.mouse.move(cx + half_w, cy, steps=10)
    page.mouse.move(cx, cy + half_h, steps=10)
    page.mouse.move(cx - half_w, cy, steps=10)
    page.mouse.up()


def grade_and_read(page):
    page.locator("#reveal-button").click()
    page.wait_for_function(
        "!document.getElementById('check-after').hidden && ['Верно', 'Неверно', 'Ошибка'].includes(document.getElementById('result-badge').textContent)",
        timeout=20000,
    )
    page.wait_for_timeout(100)
    return {
        "badge": page.locator("#result-badge").text_content(),
        "score": page.locator("#result-score").inner_text(),
        "reason": page.locator("#result-reason").inner_text(),
        "color": page.locator("#color-check").inner_text(),
        "retry": page.locator("#retry-button").is_visible(),
        "next": page.locator("#next-button").is_visible(),
    }


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="msedge",
            headless=True,
            args=["--no-sandbox", "--disable-crashpad", "--disable-breakpad"],
        )
        context = browser.new_context(viewport={"width": 1440, "height": 1000})
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)

        reset_app(page)
        catalog = page.evaluate(
            """() => ({
                count: SYMBOLS.length,
                titles: SYMBOLS.map((symbol) => symbol.title),
                descriptionsRemoved: SYMBOLS.every((symbol) => !('subtitle' in symbol) && !('hint' in symbol)),
            })"""
        )
        check(catalog["count"] == 83, "catalog contains 83 symbols")
        check(all(title.strip() for title in catalog["titles"]), "every symbol has a non-empty title")
        check(len(set(catalog["titles"])) == 83, "all symbol titles are unique")
        check(catalog["descriptionsRemoved"], "catalog descriptions are removed")
        check(page.locator(".task-subtitle, .card-subtitle").count() == 0, "interface subtitles are removed")
        longest = page.evaluate(
            "() => SYMBOLS.reduce((result, symbol) => symbol.title.length > result.title.length ? symbol : result)"
        )
        assert_static(page, "desktop trainer")
        assert_targets(page, "desktop trainer")
        check(page.locator(".size-button").count() == 0, "brush size controls are removed")

        # Text in the source is not part of grading: draw the shape without any lettering.
        open_symbol(page, "пункт управления", "regiment-command-post")
        page.locator('[data-color="red"]').click()
        draw_hq_shape(page)
        hq = grade_and_read(page)
        check(hq["badge"] == "Верно", "HQ shape without lettering is accepted")
        check(hq["score"] == "100%", "HQ shape gets a full shape score")
        assert_static(page, "desktop trainer result")

        # A tank shape still passes.
        page.locator("#next-button").click()
        page.wait_for_timeout(200)
        open_symbol(page, "танк", "tanks-general")
        page.locator('[data-color="red"]').click()
        draw_tank_shape(page, "red", "tanks-general")
        tank = grade_and_read(page)
        check(tank["badge"] == "Верно", "tank shape is accepted")
        check(int(tank["score"].replace("%", "")) >= 80, "tank shape has a high score")
        check(page.locator("#header-mastered").inner_text() == "2", "automatic result updates progress")

        # Wrong shape.
        page.locator("#next-button").click()
        page.wait_for_timeout(150)
        open_symbol(page, "танк", "tanks-general")
        page.locator('[data-color="red"]').click()
        draw_tank_shape(page, "red", "communication-nodes-field")
        wrong = grade_and_read(page)
        check(wrong["badge"] == "Неверно", "wrong circle is rejected for a tank")
        check(wrong["retry"], "wrong result offers a retry")
        page.locator("#retry-button").click()
        check(page.locator("#check-before").is_visible(), "retry returns to the drawing state")

        # Wrong color.
        page.locator('[data-color="black"]').click()
        draw_tank_shape(page, "black", "tank")
        color_wrong = grade_and_read(page)
        check(color_wrong["badge"] == "Неверно", "wrong color is rejected")
        check("цвет" in color_wrong["color"].lower(), "wrong color is explained")

        # Paginated atlas and progress are static.
        page.locator('.main-nav a[href="#atlas"]').click()
        page.wait_for_timeout(250)
        page.locator("#atlas-search").fill("")
        page.wait_for_timeout(150)
        check(page.locator(".atlas-card").count() == 12, "desktop atlas shows 12 cards per page")
        check(page.locator("#atlas-page-info").inner_text() == "1 / 7", "desktop atlas reports 7 pages")
        assert_static(page, "desktop atlas")
        assert_targets(page, "desktop atlas")
        assert_full_titles(page, "desktop atlas")
        page.locator("#atlas-next").click()
        page.wait_for_timeout(150)
        check(page.locator("#atlas-page-info").inner_text() == "2 / 7", "atlas next page works")
        page.screenshot(path=str(SHOTS / "final-auto-atlas.png"))

        page.locator("#atlas-search").fill(longest["title"])
        page.wait_for_timeout(150)
        check(page.locator(".atlas-card").count() == 1, "search finds a symbol by its full title")
        check(page.locator(".card-title").inner_text() == longest["title"], "longest title is shown in full")
        assert_full_titles(page, "desktop longest title")
        assert_static(page, "desktop longest title")
        page.locator("#atlas-search").fill("")

        page.locator('.main-nav a[href="#progress"]').click()
        page.wait_for_timeout(200)
        check(page.locator("#stat-wrong").inner_text() == "2", "wrong answers are counted")
        assert_static(page, "desktop progress")
        assert_targets(page, "desktop progress")
        page.screenshot(path=str(SHOTS / "final-auto-progress.png"))
        check(not errors, f"no browser errors: {errors}")

        # Mobile static states.
        for width, height in ((390, 844), (320, 700)):
            page.set_viewport_size({"width": width, "height": height})
            page.locator('.main-nav a[href="#trainer"]').click()
            page.wait_for_timeout(200)
            assert_static(page, f"{width}x{height} trainer")
            assert_targets(page, f"{width}x{height} trainer")
            page.screenshot(path=str(SHOTS / f"final-auto-trainer-{width}.png"))

            page.locator('.main-nav a[href="#atlas"]').click()
            page.wait_for_timeout(200)
            assert_static(page, f"{width}x{height} atlas")
            assert_targets(page, f"{width}x{height} atlas")
            assert_full_titles(page, f"{width}x{height} atlas")
            page.screenshot(path=str(SHOTS / f"final-auto-atlas-{width}.png"))

            page.locator("#atlas-search").fill(longest["title"])
            page.wait_for_timeout(150)
            check(page.locator(".card-title").inner_text() == longest["title"], f"{width}x{height}: longest title is shown in full")
            assert_full_titles(page, f"{width}x{height} longest title")
            assert_static(page, f"{width}x{height} longest title")

            page.locator('.main-nav a[href="#progress"]').click()
            page.wait_for_timeout(200)
            assert_static(page, f"{width}x{height} progress")
            assert_targets(page, f"{width}x{height} progress")
            page.screenshot(path=str(SHOTS / f"final-auto-progress-{width}.png"))

        browser.close()


if __name__ == "__main__":
    main()
