import type { Drop } from '#shared/studio/drop-preview.ts';

import { command, parseFilter } from '../core/studio.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const read = (path: string) => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
const fallback = await read('../data/originFilter.filter');
const published = await read('../../../pages-data/let_me_in.filter');

async function generate() {
  const { publishFilter } = await import('../render/publish.ts');
  const { readMarket } = await import('#market/snapshot.ts');

  return publishFilter(readMarket(JSON.parse(await read('../../../pages-data/market.json'))), fallback).filter;
}

for (const [name, getSource] of Object.entries({ fallback: () => fallback, published: () => published, generated: generate })) {
  test(name + ': campaign focus labels respect area boundaries, rarity and valuable overrides', async () => {
    const { rules } = parseFilter(await getSource());
    const drop = (areaLevel: number, changes: Partial<Drop> = {}) => previewDrop(rules, {
      base: 'Voodoo Focus',
      itemClass: 'Foci',
      rarity: 'Normal',
      itemLevel: 35,
      areaLevel,
      quality: 0,
      sockets: 0,
      gemLevel: 0,
      waystoneTier: 0,
      stack: 1,
      identified: false,
      unidentifiedItemTier: 1,
      ...changes,
    }).rule;

    for (const area of [33, 34, 35]) {
      for (const rarity of ['Normal', 'Magic', 'Rare']) {
        for (const base of ['Voodoo Focus', 'Antler Focus', 'Engraved Focus', 'Tonal Focus', 'Crystal Focus', 'Woven Focus', 'Druidic Focus']) {
          for (const itemLevel of [33, 35, 37]) {
            const rule = drop(area, { base, rarity, itemLevel });
            const font = Number(command(rule, 'SetFontSize'));

            assert.match(rule.header, /^Show/u);
            assert.ok(font > 0 && font <= 24, name + ': expected a small ' + rarity + ' ' + base + ' label in area ' + area);

            for (const effect of ['PlayAlertSound', 'PlayAlertSoundPositional', 'CustomAlertSound', 'CustomAlertSoundOptional', 'PlayEffect', 'MinimapIcon'])
              assert.equal(command(rule, effect), '');
          }
        }
      }

      assert.equal(command(drop(area, { rarity: 'Unique' }), 'SetFontSize'), '36');
      assert.match(drop(area, { sockets: 3 }).header, /^Show # Extra socket/u);
      assert.equal(command(drop(area, { quality: 21 }), 'SetFontSize'), '36');
      assert.equal(command(drop(area, { itemClass: 'Wands', base: 'Frigid Wand' }), 'SetFontSize'), '36');
    }

    for (const area of [32, 36]) {
      const common = drop(area);
      assert.match(common.header, /^Show/u);
      assert.equal(command(common, 'SetFontSize'), '36');
    }

    assert.match(drop(79).header, /^Hide/u);
  });
}
