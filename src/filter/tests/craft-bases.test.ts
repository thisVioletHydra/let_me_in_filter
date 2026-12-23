import type { Drop } from '../../studio/drop-preview.ts';

import { crossbow } from '../../studio/crafting/crossbow.ts';
import { targets } from '../../studio/crafting/targets.ts';
import { previewDrop } from '../../studio/drop-preview.ts';
import { parseFilter, tags } from '../core/studio.ts';

import bases from '../../data/magic-bases.json' with { type: 'json' };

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
  test('recipe and exceptional bases are highlighted without repainting rares in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const header = (change: Partial<Drop>) => previewDrop(rules, { ...drop, ...change }).rule.header;

    // Craft highlight and the recipes on the site must list the same bases.
    const highlighted = rules
      .filter((rule) => /Magic bases|White craft bases/u.test(rule.header))
      .flatMap((rule) => tags(rule, 'BaseType'));
    const recipes = [...bases, ...targets, crossbow].map((row) => row.base);
    assert.deepEqual([...new Set(highlighted)].sort(), [...new Set(recipes)].sort());
    assert.doesNotMatch(header({ base: 'Freebooter Cap', itemClass: 'Helmets', rarity: 'Magic', itemLevel: 81 }), /craft bases|Magic bases/iu);
    assert.equal(header({ base: 'Iron Hat', itemClass: 'Helmets', sockets: 2 }), 'Show # Exceptional craft bases');
    assert.equal(header({ base: 'Iron Hat', itemClass: 'Helmets', quality: 21 }), 'Show # Exceptional craft bases');
    assert.notEqual(header({ base: 'Rusted Cuirass', itemClass: 'Body Armours', sockets: 2 }), 'Show # Exceptional craft bases');
    assert.equal(header({ rarity: 'Rare', identified: false, unidentifiedItemTier: 5, sockets: 3, quality: 25 }), 'Show # Equipment tier 5');
    assert.doesNotMatch(header({ rarity: 'Unique', sockets: 3, quality: 25 }), /craft bases/iu);
  });
}
