import type { Drop } from '../../studio/drop-preview.ts';

import { previewDrop } from '../../studio/drop-preview.ts';
import { extractItem } from '../../studio/extractor.ts';
import { parseFilter } from '../core/studio.ts';

import bases from '../../data/magic-bases.json' with { type: 'json' };
import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

for (const path of ['../data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('magic bases and identified affixes in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const knife = extractItem('Item Class: Daggers\nRarity: Magic\nDischarging Ornate Knife of Celebration\n--------\nItem Level: 81', ['Ornate Knife']);
    assert.ok(knife);
    assert.match(previewDrop(rules, { ...knife.sample, areaLevel: 80, base: knife.base }).rule.header, /Magic bases .*affix/u);

    for (const base of bases) {
      const sample: Drop = { ...knife.sample, areaLevel: 80, base: base.base, itemLevel: base.level, identified: false };
      const expected = base.priority ? 'priority' : 'check';
      assert.ok(previewDrop(rules, sample).rule.header.endsWith(expected), base.base);

      for (const mod of base.mods) {
        const item = { ...sample, identified: true, magicName: mod + ' ' + base.base };
        assert.match(previewDrop(rules, item).rule.header, /Magic bases .*affix/u);
      }

      for (const change of [{ rarity: 'Rare' }, { rarity: 'Normal' }, { corrupted: true }, { itemLevel: base.level - 1 }]) {
        assert.doesNotMatch(previewDrop(rules, { ...sample, ...change }).rule.header, /Magic bases/u);
      }
    }
  });
}
