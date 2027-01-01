"""Builds what the checker needs to read reward rows by their rune icons.

Save https://poe2db.tw/us/Runeshape_Combinations to a file and run, from the repository:
    python3 sh/expedition-runes.py page.html
Needs Pillow. Also generates the versioned data-only catalog pages-data/expedition-runes.json.
Use --catalog-only for an existing glyph set (never changes the native fallback files).
"""
import html
import io
import json
import re
from pathlib import Path
import sys
import urllib.request

from PIL import Image

ICON = r'https://cdn\.poe2db\.tw/image/Art/2DArt/UIImages/InGame/Expedition/Remnant/\w+\.webp'
# The glyph as the list draws it at 1080p, without its border: see runes.rs.
CELL, EDGE = 36, 4

page = open(sys.argv[1], encoding='utf-8').read()
icons = sorted(set(re.findall(ICON, page)))
names = [url.rsplit('/', 1)[1][:-5] for url in icons]

templates = bytearray()
for url in icons:
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Referer': 'https://poe2db.tw/'})
    icon = Image.open(io.BytesIO(urllib.request.urlopen(request, timeout=30).read())).convert('RGBA')
    # The site's icon glows around a light core; in the game that core is dark ink on parchment.
    core = Image.new('L', icon.size)
    core.putdata([255 - max(0, min(255, int((min(r, g, b) * a / 255 - 90) * 2))) for r, g, b, a in icon.getdata()])
    cell = core.resize((CELL, CELL), Image.BILINEAR)
    templates += cell.crop((EDGE, EDGE, CELL - EDGE, CELL - EDGE)).tobytes()

found = {}
for block in re.split(r'<div class="col"><div class="d-flex border-top rounded">', page)[1:]:
    runes = re.findall(r'Expedition/Remnant/(\w+)\.webp', block)
    title = re.search(r'<div><span>(.*?)</span> <span class="default small">', block, re.S)
    if not runes or not title:
        continue
    reward = ' '.join(html.unescape(re.sub(r'<[^>]+>', '', title.group(1))).split())
    stack = re.search(r' x(\d+)$', reward)
    count = int(stack.group(1)) if stack else 1
    reward = reward[:stack.start()] if stack else reward
    found.setdefault(tuple(names.index(rune) for rune in runes), set()).add((reward, count))

# Runes that give different rewards, say at different levels, are left to the text reader.
recipes = [[list(runes), *next(iter(rewards))] for runes, rewards in sorted(found.items()) if len(rewards) == 1]
# Images are not hot-patchable: a changed glyph set/order requires a signed native release.
catalog_only = '--catalog-only' in sys.argv[2:]
old_binary = Path('src-tauri/src/runes.bin')
if catalog_only and bytes(templates) != old_binary.read_bytes():
    raise SystemExit('The glyph set changed. A native release is required; no files were written.')
if not 1 <= len(recipes) <= 2048:
    raise SystemExit('Unexpected recipe count; no files were written.')
for ids, name, count in recipes:
    if not (2 <= len(ids) <= 10 and max(ids) < len(names) and 1 <= count <= 1000
            and re.fullmatch(r"[A-Za-z0-9 '(),:-]{1,96}", name)
            and name.strip() == name and re.search(r'[A-Za-z0-9]', name)):
        raise SystemExit(f'Invalid recipe: {ids!r} {name!r} {count!r}; no files were written.')
fingerprint = 0xcbf29ce484222325
for value in templates:
    fingerprint = ((fingerprint ^ value) * 0x100000001b3) & 0xffffffffffffffff
template_set = f'glyph28-{fingerprint:016x}'
catalog_path = Path('pages-data/expedition-runes.json')
previous = json.loads(catalog_path.read_text(encoding='utf-8'))
changed = previous['templateSet'] != template_set or previous['recipes'] != recipes
revision = previous['revision'] + int(changed)
header = dict(schema=1, revision=revision, templateSet=template_set, rows=len(recipes))
rows = ',\n'.join(json.dumps(recipe, separators=(',', ':')) for recipe in recipes)
body = '[\n' + rows + '\n]'
document = json.dumps(header, separators=(',', ':'))[:-1] + ',"recipes":' + body + '}\n'
if len(document.encode()) > 256 * 1024:
    raise SystemExit('Feed exceeds the size limit; no files were written.')
if not catalog_only:
    old_binary.write_bytes(templates)
    Path('src-tauri/src/runes.json').write_text(body + '\n', encoding='utf-8')
catalog_path.write_text(document, encoding='utf-8')
print(f'{len(names)} runes, {len(recipes)} recipes, revision {revision}, {len(found) - len(recipes)} ambiguous')
