import type { Drop } from '#shared/studio/drop-preview.ts';

import { previewDrop } from '#shared/studio/drop-preview.ts';
import { extractItem } from '#shared/studio/extractor.ts';
import { parseFilter } from '#filter/core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

for (const path of ['../../../filter/data/originFilter.filter', '../../../../pages-data/let_me_in.filter']) {
  test('salvage quality gear is not shown from area level 79 in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const boots = extractItem('Item Class: Boots\nRarity: Normal\nRough Greaves\n--------\nQuality: +10%\nItem Level: 80', ['Rough Greaves']);
    assert.ok(boots);

    for (const rarity of ['Normal', 'Magic'] as const) {
      const sample: Drop = { ...boots.sample, base: boots.base, rarity, identified: false, unidentifiedItemTier: 3, areaLevel: 80 };
      const header = (areaLevel: number) => previewDrop(rules, { ...sample, areaLevel }).rule.header;

      assert.match(header(78), /^Show/u, rarity);
      assert.match(header(79), /^Hide/u, rarity);
      assert.match(header(80), /^Hide/u, rarity);
      // Quality above 20% is an exceptional base, not salvage.
      assert.match(previewDrop(rules, { ...sample, areaLevel: 80, quality: 23 }).rule.header, /^Show/u, rarity);
    }
  });
}
