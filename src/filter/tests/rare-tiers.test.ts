import type { Drop } from '../../studio/drop-preview.ts';

import { previewDrop } from '../../studio/drop-preview.ts';
import { parseFilter } from '../core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const drop: Drop = {
  base: 'Iron Hat',
  itemClass: 'Helmets',
  rarity: 'Rare',
  itemLevel: 82,
  areaLevel: 80,
  gemLevel: 0,
  stack: 1,
  waystoneTier: 0,
  quality: 0,
  sockets: 0,
  identified: false,
};

for (const path of ['../data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('maps hide rares below tier 3 and keep the valuable ones: ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const shown = (part: Partial<Drop>): boolean => previewDrop(rules, { ...drop, ...part }).rule.header.startsWith('Show');

    for (const unidentifiedItemTier of [0, 1, 2]) {
      assert.equal(shown({ unidentifiedItemTier }), false);
      assert.equal(shown({ unidentifiedItemTier, quality: 20, sockets: 2 }), false);
      assert.equal(shown({ unidentifiedItemTier, areaLevel: 64 }), true);
    }

    for (const unidentifiedItemTier of [3, 4, 5])
      assert.equal(shown({ unidentifiedItemTier }), true);

    assert.equal(shown({ identified: true }), false);
    assert.equal(shown({ sockets: 3 }), true);
    assert.equal(shown({ base: 'Rusted Cuirass', itemClass: 'Body Armours', sockets: 3 }), true);
    assert.equal(shown({ base: 'Twisted Amulet', itemClass: 'Amulets', unidentifiedItemTier: 1 }), true);
    assert.equal(shown({ base: 'Breach Ring', itemClass: 'Rings' }), true);
    assert.equal(shown({ base: 'Utility Belt', itemClass: 'Belts' }), true);
    assert.equal(shown({ base: 'Ruby', itemClass: 'Jewels' }), true);
    assert.equal(shown({ rarity: 'Unique', identified: false }), true);
  });
}
