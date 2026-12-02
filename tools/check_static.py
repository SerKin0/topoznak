import re
import sys
from pathlib import Path
from urllib.parse import unquote

from lxml import html

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")

failures = []


def check(condition, message):
    if not condition:
        failures.append(message)
        print(f"FAIL: {message}")
    else:
        print(f"PASS: {message}")


index_text = (ROOT / "index.html").read_text(encoding="utf-8")
tree = html.fromstring(index_text)

ids = tree.xpath("//*[@id]/@id")
duplicates = sorted({item for item in ids if ids.count(item) > 1})
check(not duplicates, f"HTML ids are unique: duplicates={duplicates}")

for element in tree.xpath("//button"):
    if element.get("type") is None:
        failures.append(f"button without type: {element.text_content()[:40]}")
check(not [item for item in failures if item.startswith("button without type")], "every button has a type")

inputs = tree.xpath("//input | //select | //textarea")
for field in inputs:
    field_id = field.get("id")
    if field_id:
        labels = tree.xpath(f"//label[@for='{field_id}']")
        check(bool(labels), f"input #{field_id} has a label")
    else:
        parent_label = field.xpath("ancestor::label[1]")
        check(bool(parent_label), f"input {field.get('type')} is wrapped in a label")

for image in tree.xpath("//img"):
    check(image.get("alt") is not None, f"img has alt: {image.get('src')}")
    check(bool(image.get("width")) and bool(image.get("height")), f"img has dimensions: {image.get('src')}")

for link in tree.xpath("//a[@href]"):
    href = link.get("href")
    if href.startswith("#"):
        target = href[1:]
        check(bool(tree.xpath(f"//*[@id='{target}']")), f"hash target exists: {href}")

check('name="viewport"' in index_text and "user-scalable=no" not in index_text, "viewport allows zoom")
check('lang="ru"' in index_text, "document language is Russian")
check("<title>" in index_text, "document has a title")
check("<main" in index_text and "<header" in index_text and "<footer" in index_text, "document has landmarks")

all_text_files = list(ROOT.glob("*.html")) + list(ROOT.glob("*.css")) + list(ROOT.glob("*.js")) + list(ROOT.glob("*.md"))
for path in all_text_files:
    text = path.read_text(encoding="utf-8")
    if "\u2014" in text:
        failures.append(f"em dash found in {path.name}")
    if re.search(r"[\U0001F300-\U0001FAFF]", text):
        failures.append(f"emoji found in {path.name}")
check(not [item for item in failures if "em dash" in item or "emoji" in item], "no em dashes or emoji in source text")

for path in ROOT.glob("assets/symbols/*.png"):
    check(path.stat().st_size > 1000, f"asset is non-trivial: {path.name}")

print("\nFAILURES:", len(failures))
for failure in failures:
    print("-", failure)
