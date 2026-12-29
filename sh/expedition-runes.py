"""Builds what the checker needs to read reward rows by their rune icons.

Save https://poe2db.tw/us/Runeshape_Combinations to a file and run, from the repository:
    python3 sh/expedition-runes.py page.html
Needs Pillow. Writes src-tauri/src/runes.json and runes.bin; run again after a game patch.
"""
import html
import io
import json
import re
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
with open('src-tauri/src/runes.bin', 'wb') as file:
    file.write(templates)
with open('src-tauri/src/runes.json', 'w', encoding='utf-8') as file:
    rows = ',\n'.join(json.dumps(recipe, separators=(',', ':')) for recipe in recipes)
    file.write('[\n' + rows + '\n]\n')
print(f'{len(names)} runes, {len(recipes)} recipes, {len(found) - len(recipes)} ambiguous')
