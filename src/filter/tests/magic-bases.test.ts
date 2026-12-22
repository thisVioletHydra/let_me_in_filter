import { craftProfit } from '../../studio/craft-profit.ts';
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

      const normal = { ...sample, rarity: 'Normal' };
      assert.equal(previewDrop(rules, normal).rule.header.endsWith('White craft bases'), base.kind === 'wand');
      for (const change of [{ corrupted: true }, { itemLevel: base.level - 1 }]) {
        assert.doesNotMatch(previewDrop(rules, { ...normal, ...change }).rule.header, /White craft bases/u);
      }

      for (const change of [{ rarity: 'Rare' }, { rarity: 'Normal' }, { corrupted: true }, { itemLevel: base.level - 1 }]) {
        assert.doesNotMatch(previewDrop(rules, { ...sample, ...change }).rule.header, /Magic bases/u);
      }
    }
  });
}

test('craft costs include discarded bases, failed reforges and salvage', () => {
  const attempt = craftProfit(0.1, 0.025, 0.5, 0.75, 1 / 3, 6, 0);
  assert.equal(attempt.cost, 1);
  assert.equal(attempt.net, 1);
  assert.equal(attempt.perHit, 3);
  assert.equal(attempt.breakEven, 3);
  assert.equal(craftProfit(0, 0, 1, 1, 0.25, 2, 0.4).net.toFixed(2), '-0.20');
});
