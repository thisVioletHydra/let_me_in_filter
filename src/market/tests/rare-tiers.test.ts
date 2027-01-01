import type { Drop } from '#shared/studio/drop-preview.ts';

import { previewDrop } from '#shared/studio/drop-preview.ts';
import { parseFilter } from '#filter/core/studio.ts';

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

for (const path of ['../../filter/data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('maps hide rares below tier 3 and keep the valuable ones: ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const shown = (part: Partial<Drop>): boolean => previewDrop(rules, { ...drop, ...part }).rule.header.startsWith('Show');

    for (const unidentifiedItemTier of [0, 1, 2]) {
      assert.equal(shown({ unidentifiedItemTier }), false);
      assert.equal(shown({ unidentifiedItemTier, quality: 20, sockets: 1 }), false);
      // One socket over the orb limit shines whatever the tier.
      assert.equal(shown({ unidentifiedItemTier, sockets: 2 }), true);
      assert.equal(shown({ unidentifiedItemTier, areaLevel: 64 }), true);
    }

    for (const unidentifiedItemTier of [3, 4, 5])
      assert.equal(shown({ unidentifiedItemTier }), true);

    assert.equal(shown({ identified: true }), false);
    assert.equal(shown({ sockets: 3 }), true);
    assert.equal(shown({ base: 'Rusted Cuirass', itemClass: 'Body Armours', sockets: 3 }), true);
    assert.equal(shown({ base: 'Twisted Amulet', itemClass: 'Amulets', unidentifiedItemTier: 1 }), true);
    assert.equal(shown({ base: 'Breach Ring', itemClass: 'Rings' }), true);
    assert.equal(shown({ base: 'Utility Belt', itemClass: 'Belts' }), false);
    assert.equal(shown({ base: 'Utility Belt', itemClass: 'Belts', rarity: 'Normal' }), true);
    assert.equal(shown({ base: 'Ruby', itemClass: 'Jewels' }), true);
    assert.equal(shown({ rarity: 'Unique', identified: false }), true);
  });

  test('maps hide unidentified magic gear below tier 3: ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const shown = (part: Partial<Drop>): boolean => previewDrop(rules, { ...drop, rarity: 'Magic', ...part }).rule.header.startsWith('Show');
    // The bow from the report: a craft base of level 81 with tier 2.
    const bow = { base: 'Gemini Bow', itemClass: 'Bows', itemLevel: 81, unidentifiedItemTier: 2 };

    assert.equal(shown(bow), false);
    // The belt from the report: identified, with a cheap mod. Only the white one is a chance base.
    const belt = { base: 'Utility Belt', itemClass: 'Belts', itemLevel: 81, identified: true };

    assert.equal(shown(belt), false);
    assert.equal(shown({ ...belt, itemLevel: 84 }), false);
    assert.equal(shown({ ...belt, rarity: 'Normal' }), true);
    assert.equal(shown({ base: 'Breach Ring', itemClass: 'Rings', identified: true }), true);
    assert.equal(shown({ ...bow, quality: 20 }), false);
    // A ticked craft base shows from tier 3.
    assert.equal(shown({ base: 'Siphoning Wand', itemClass: 'Wands', itemLevel: 81, unidentifiedItemTier: 3 }), true);
    assert.equal(shown({ itemLevel: 84, unidentifiedItemTier: 1 }), false);
    assert.equal(shown({ base: 'Ancestral Tiara', sockets: 2, unidentifiedItemTier: 1 }), true);
    assert.equal(shown({ base: 'Ruby', itemClass: 'Jewels' }), true);
    // Salvage quality stops mattering from area level 79.
    assert.equal(shown({ base: 'Ultimate Life Flask', itemClass: 'Life Flasks', quality: 10, areaLevel: 78 }), true);
    assert.equal(shown({ base: 'Ultimate Life Flask', itemClass: 'Life Flasks', quality: 10, areaLevel: 79 }), false);
    assert.equal(shown({ base: 'Ultimate Life Flask', itemClass: 'Life Flasks', quality: 10, areaLevel: 80 }), false);
    assert.equal(shown({ rarity: 'Normal', base: 'Blacksteel Sabatons', itemClass: 'Boots' }), true);
  });
}
