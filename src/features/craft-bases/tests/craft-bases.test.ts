import type { Drop } from '../../../shared/studio/drop-preview.ts';

import { previewDrop } from '../../../shared/studio/drop-preview.ts';
import { parseFilter, tags } from '../../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const drop: Drop = {
  base: 'Fanatic Bow',
  itemClass: 'Bows',
  rarity: 'Normal',
  itemLevel: 82,
  areaLevel: 80,
  gemLevel: 0,
  stack: 1,
  waystoneTier: 0,
  quality: 0,
  sockets: 0,
  identified: true,
};

const published = ['Attuned Wand', 'Blacksteel Sabatons', 'Dragonscale Boots', 'Elaborate Sandals', 'Khanda', 'Ornate Knife', 'Plate Piercer', 'Siphoning Wand'];
const all = [...published, 'Dueling Wand', 'Gemini Bow'].sort();

for (const path of ['../../../filter/data/originFilter.filter', '../../../../pages-data/let_me_in.filter']) {
  test('only priced recipe bases get the craft frame without repainting rares in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const header = (change: Partial<Drop>) => previewDrop(rules, { ...drop, ...change }).rule.header;

    // Only bases whose saved prices pay for the craft may be highlighted.
    const highlighted = rules
      .filter((rule) => rule.enabled && /Magic bases|White craft bases/u.test(rule.header))
      .flatMap((rule) => tags(rule, 'BaseType'));
    assert.deepEqual([...new Set(highlighted)].sort(), path.includes('pages-data') ? published : all);
    assert.doesNotMatch(header({ base: 'Freebooter Cap', itemClass: 'Helmets', rarity: 'Magic', itemLevel: 81 }), /craft bases|Magic bases/iu);
    assert.equal(header({ base: 'Iron Hat', itemClass: 'Helmets', sockets: 2 }), 'Show # Extra socket | any base');

    // The purple frame belongs to priced recipes only.
    for (const rule of rules.filter((entry) => entry.lines.some((line) => line.includes('140 77 235')))) {
      assert.match(rule.header, /Magic bases|White craft bases/u);
    }

    assert.equal(header({ rarity: 'Rare', identified: false, unidentifiedItemTier: 5, sockets: 2, quality: 25 }), 'Show # Equipment tier 5');
    // A bow past its orb limit is exceptional, and that look wins over the tier.
    assert.equal(header({ rarity: 'Rare', identified: false, unidentifiedItemTier: 5, sockets: 3 }), 'Show # Extra socket | any base');
    assert.doesNotMatch(header({ rarity: 'Unique', sockets: 3, quality: 25 }), /craft bases|Extra socket/iu);
  });
}
