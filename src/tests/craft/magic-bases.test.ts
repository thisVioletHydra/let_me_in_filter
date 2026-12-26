import type { Drop } from '../../studio/preview/drop-preview.ts';

import { essenceCrafts } from '../../studio/crafting/essences.ts';
import { margin, targets } from '../../studio/crafting/targets.ts';
import { craftTrade } from '../../studio/crafting/trade.ts';
import { craftProfit } from '../../studio/crafting/profit.ts';
import { previewDrop } from '../../studio/preview/drop-preview.ts';
import { extractItem } from '../../studio/preview/extractor.ts';
import { parseFilter } from '../../filter/core/studio.ts';

import bases from '../../data/magic-bases.json' with { type: 'json' };
import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

for (const path of ['../../filter/data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
  test('magic bases and identified affixes in ' + path, async () => {
    const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
    const knife = extractItem('Item Class: Daggers\nRarity: Magic\nDischarging Ornate Knife of Celebration\n--------\nItem Level: 81', ['Ornate Knife']);
    assert.ok(knife);
    assert.match(previewDrop(rules, { ...knife.sample, areaLevel: 80, base: knife.base }).rule.header, /Magic bases .*affix/u);

    // Mod names that pay for themselves; every other identified magic item stays plain.
    const good: Record<string, string[]> = {
      'Attuned Wand': ['Sorceror\'s'],
      'Siphoning Wand': ['Sorceror\'s'],
      'Ornate Knife': ['of Celebration'],
      'Plate Piercer': ['of Celebration'],
      'Blacksteel Sabatons': ['Hellion\'s'],
      'Elaborate Sandals': ['Hellion\'s'],
      'Dragonscale Boots': ['Hellion\'s'],
      // Off by default, so only the source file frames them.
      ...path.includes('pages-data') ? {} : { 'Gemini Bow': ['Tyrannical', 'Merciless'], 'Dueling Wand': ['Desolating'] },
    };

    for (const base of bases) {
      const mods = good[base.base];
      const sample: Drop = { ...knife.sample, areaLevel: 80, base: base.base, itemLevel: base.level, identified: false };
      const header = (change: Partial<Drop>) => previewDrop(rules, { ...sample, ...change }).rule.header;

      if (mods === undefined) {
        assert.doesNotMatch(header({}), /Magic bases/u, base.base);
      } else {
        for (const unidentifiedItemTier of [3, 5])
          assert.match(header({ unidentifiedItemTier }), /Magic bases \| (?:priority|check)$/u, base.base);

        assert.match(header({ areaLevel: 64 }), /Magic bases \| (?:priority|check)$/u, base.base);

        for (const unidentifiedItemTier of [0, 1, 2])
          assert.match(header({ unidentifiedItemTier }), /^Hide/u, base.base);
      }

      for (const mod of base.mods) {
        const item = { identified: true, magicName: mod + ' ' + base.base };
        assert.equal(/Magic bases .*affix/u.test(header(item)), mods?.includes(mod) ?? false, base.base + ' ' + mod);
      }

      assert.doesNotMatch(header({ identified: true, magicName: 'Weak ' + base.base }), /Magic bases/u, base.base);
      assert.equal(header({ rarity: 'Normal' }).endsWith('White craft bases'), base.base === 'Blacksteel Sabatons', base.base);

      for (const change of [{ rarity: 'Rare' }, { corrupted: true }, { itemLevel: base.level - 1 }]) {
        assert.doesNotMatch(header(change), /Magic bases|White craft bases/u, base.base);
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

test('white base rejects consume setup but final materials are spent only on hits', () => {
  const route = craftProfit(0.05, 0.05, 0.5, 0.3, 1 / 3, 4, 0, 1);
  assert.equal(route.cost, 0.5);
  assert.equal(route.perHit, 2.5);
  assert.equal(route.breakEven, 2.5);
  assert.equal(route.net, 0.5);
  assert.equal(route.perBase, 0.25);
  assert.equal(route.hitRate, 1 / 6);
});

test('crafting searches keep input rarity and compare the correct boot mods on Instant Buyout', () => {
  const boots = bases.find(base => base.base === 'Blacksteel Sabatons');
  assert.ok(boots);

  for (const white of [false, true]) {
    for (const finish of [false, true]) {
      const url = new URL(craftTrade(boots, 'Test League', white, finish));
      const { query } = JSON.parse(url.searchParams.get('q') ?? '{}');
      assert.equal(query.type, boots.base);
      assert.equal(query.status.option, 'securable');
      const fields = query.filters.type_filters.filters;
      assert.equal(fields.ilvl.min, 82);
      assert.equal(fields.rarity.option, finish ? 'rare' : white ? 'normal' : 'magic');
      const modifiers = query.stats[0].filters;
      assert.equal(modifiers.length, finish ? 3 : white ? 0 : 1);

      if (finish) {
        assert.deepEqual(modifiers, [
          { id: 'explicit.stat_2250533757', value: { min: white ? 30 : 35 } },
          { id: 'explicit.stat_3299347043', value: { min: 100 } },
          { id: 'explicit.stat_3510243006' },
        ]);
      }
    }
  }
});

test('weapon recipes search for speed and bloodmark only on the finished weapon', () => {
  for (const base of bases.filter(entry => entry.compOnly)) {
    for (const white of [false, true]) {
      const first = new URL(craftTrade(base, 'League', white));
      const last = new URL(craftTrade(base, 'League', white, true));
      assert.deepEqual(JSON.parse(first.searchParams.get('q') ?? '{}').query.stats[0].filters, []);
      assert.equal(JSON.parse(last.searchParams.get('q') ?? '{}').query.stats[0].filters.length, 2);
    }
  }
});

test('one essence searches preserve the original mod without requiring blood', () => {
  for (const { search, cost } of essenceCrafts) {
    assert.ok(cost > 0);

    for (const finished of [false, true]) {
      const url = new URL(craftTrade(search, 'Test', false, finished));
      const { query } = JSON.parse(url.searchParams.get('q') ?? '{}');
      assert.equal(query.status.option, 'securable');
      assert.equal(query.filters.type_filters.filters.rarity.option, finished ? 'rare' : 'magic');
      const expected = [{ id: 'explicit.stat_' + search.stat, value: { min: search.min } }];

      if (finished) expected.push({ id: 'explicit.stat_' + search.finishStat, value: { min: search.finishMin } });

      assert.deepEqual(query.stats[0].filters, expected);
    }
  }
});

test('one divine threshold includes the lost sale of the base and the essence', () => {
  assert.equal(margin(1, 0.02, 2), 0.98);
  assert.equal(margin(1, 0.02, 2.02), 1);
  assert.equal(margin(0, 0.02, 2), null);

  for (const row of targets) {
    for (const finished of [false, true]) {
      const url = new URL(craftTrade(row, 'Test', false, finished));
      const { query } = JSON.parse(url.searchParams.get('q') ?? '{}');
      assert.equal(query.type, row.base);
      assert.equal(query.status.option, 'securable');
      const stats = query.stats[0].filters;
      assert.equal(stats.length, finished ? 2 : 1);
      assert.equal(stats[0].id, 'explicit.stat_' + row.stat);

      if (finished) assert.equal(stats[1].id, 'explicit.stat_' + row.finishStat);
    }
  }
});
