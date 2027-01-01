import type { Drop } from '#shared/studio/drop-preview.ts';

import { command, parseFilter } from '../core/studio.ts';
import { publishFilter } from '../render/publish.ts';
import { readMarket } from '#market/snapshot.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const read = (path: string) => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
const fallback = await read('../data/originFilter.filter');
const market = readMarket(JSON.parse(await read('../../../pages-data/market.json')));
const filters = { fallback, published: await read('../../../pages-data/let_me_in.filter'), generated: publishFilter(market, fallback).filter };

for (const [name, text] of Object.entries(filters)) {
  const { rules } = parseFilter(text);
  const drop = (areaLevel: number, changes: Partial<Drop> = {}) => previewDrop(rules, {
    base: 'Rough Greaves',
    itemClass: 'Boots',
    rarity: 'Normal',
    itemLevel: 80,
    areaLevel,
    quality: 10,
    sockets: 0,
    identified: false,
    unidentifiedItemTier: 3,
    gemLevel: 0,
    stack: 1,
    waystoneTier: 0,
    ...changes,
  }).rule;

  test(name + ': every common-quality salvage rule ends before area 79', () => {
    const salvage = rules.filter(rule => rule.header.startsWith('Show') && command(rule, 'Quality') === '>= 1' && command(rule, 'AreaLevel').startsWith('<='));

    assert.ok(salvage.length >= 4);

    for (const rule of salvage)
      assert.equal(command(rule, 'AreaLevel'), '<= 78');
  });

  test(name + ': area, not item level, retires ordinary salvage', () => {
    for (const rarity of ['Normal', 'Magic']) {
      for (const itemLevel of [78, 79, 80]) {
        assert.match(drop(78, { rarity, itemLevel }).header, /^Show/u);

        for (const area of [79, 80])
          assert.match(drop(area, { rarity, itemLevel }).header, /^Hide/u);
      }
    }

    for (const area of [78, 79, 80])
      assert.match(drop(area, { rarity: 'Rare', unidentifiedItemTier: 1 }).header, /^Hide/u);
  });

  test(name + ': unrelated valuable drops keep their own rules', () => {
    for (const area of [79, 80]) {
      assert.match(drop(area, { quality: 21 }).header, /^Show/u);
      assert.match(drop(area, { sockets: 3 }).header, /^Show # Extra socket/u);
      assert.equal(command(drop(area, { rarity: 'Unique', itemClass: 'Belts', base: 'Utility Belt' }), 'SetFontSize'), '45');

      const dagger = { base: 'Ornate Knife', itemClass: 'Daggers', rarity: 'Magic', quality: 0 };

      assert.doesNotMatch(drop(area, { ...dagger, itemLevel: 79 }).header, /^Show # Magic bases/u);
      assert.match(drop(area, { ...dagger, itemLevel: 80 }).header, /^Show # Magic bases/u);
    }
  });
}
