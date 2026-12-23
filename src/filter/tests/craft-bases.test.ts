import type { Drop } from '../../studio/drop-preview.ts';

import { previewDrop } from '../../studio/drop-preview.ts';
import { parseFilter } from '../core/studio.ts';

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

for (const path of ['../data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('craft and exceptional bases stay visible without repainting rares in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const header = (change: Partial<Drop>) => previewDrop(rules, { ...drop, ...change }).rule.header;

    assert.equal(header({}), 'Show # Craft bases 1.0');
    assert.equal(header({ rarity: 'Magic' }), 'Show # Craft bases 1.0');
    assert.equal(header({ base: 'Iron Hat', itemClass: 'Helmets', sockets: 2 }), 'Show # Exceptional craft bases');
    assert.equal(header({ base: 'Iron Hat', itemClass: 'Helmets', quality: 21 }), 'Show # Exceptional craft bases');
    assert.notEqual(header({ base: 'Rusted Cuirass', itemClass: 'Body Armours', sockets: 2 }), 'Show # Exceptional craft bases');
    assert.equal(header({ rarity: 'Rare', identified: false, unidentifiedItemTier: 5, sockets: 3, quality: 25 }), 'Show # Equipment tier 5');
    assert.doesNotMatch(header({ rarity: 'Unique', sockets: 3, quality: 25 }), /craft bases/iu);
  });
}
