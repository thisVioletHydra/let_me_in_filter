import type { Drop } from '#shared/studio/drop-preview.ts';

import { command, parseFilter, tags } from '#filter/core/studio.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import fsPromises from 'node:fs/promises';

const sample: Drop = {
  base: 'Ornate Knife',
  itemClass: 'Daggers',
  rarity: 'Magic',
  itemLevel: 79,
  areaLevel: 79,
  identified: false,
  unidentifiedItemTier: 3,
  quality: 0,
  sockets: 0,
  stack: 1,
  gemLevel: 0,
  waystoneTier: 0,
};

for (const path of ['../../../filter/data/originFilter.filter', '../../../../pages-data/let_me_in.filter']) {
  const { rules } = parseFilter(await fsPromises.readFile(new URL(path, import.meta.url), 'utf8'));
  const header = (change: Partial<Drop>) => previewDrop(rules, { ...sample, ...change }).rule.header;

  test('craft marker accepts ilvl 79, not 78, including identified and campaign variants: ' + path, () => {
    for (const [itemLevel, expected] of [[78, false], [79, true], [80, true]] as const) {
      for (const change of [{}, { identified: true, magicName: 'Ornate Knife of Celebration' }, { areaLevel: 64, unidentifiedItemTier: 0 }]) {
        assert.equal(header({ ...change, itemLevel }).startsWith('Show # Magic bases'), expected, JSON.stringify({ ...change, itemLevel }));
      }
    }

    assert.doesNotMatch(header({ corrupted: true }), /Magic bases/u);
    assert.doesNotMatch(header({ unidentifiedItemTier: 2 }), /Magic bases/u);
    assert.doesNotMatch(header({ rarity: 'Rare' }), /Magic bases/u);
  });

  test('craft-marker thresholds include the optional bow without broadening other rules: ' + path, () => {
    const floors = (family: string, base: string) => [...new Set(rules
      .filter(rule => rule.header.startsWith('Show # ' + family) && tags(rule, 'BaseType').includes(base))
      .map(rule => command(rule, 'ItemLevel')))];

    for (const base of ['Ornate Knife', 'Plate Piercer', 'Gemini Bow', 'Siphoning Wand', 'Attuned Wand'])
      assert.deepEqual(floors('Magic bases', base), ['>= 79'], base);

    assert.deepEqual(floors('Magic bases', 'Dueling Wand'), ['>= 75']);
    assert.deepEqual(floors('White craft bases', 'Khanda'), ['>= 81']);
    assert.deepEqual(floors('Magic bases', 'Blacksteel Sabatons'), ['>= 82']);
    assert.deepEqual(floors('Extra socket | SSS', 'Ancestral Tiara'), ['>= 80']);
  });
}
