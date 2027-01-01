import { command, parseFilter } from '../core/studio.ts';
import { publishFilter } from '../render/publish.ts';
import { readMarket } from '#market/snapshot.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';

import craft from '#features/crafting/data/craft-sim.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';
import fsPromises from 'node:fs/promises';

const read = (path: string) => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
const fallback = await read('../data/originFilter.filter');
const market = readMarket(JSON.parse(await read('../../../pages-data/market.json')));
const bases = [...new Set(craft.bases.filter(base => base.cls === 'Belt').map(base => base.name)), 'Future Belt'];
const sources = {
  fallback,
  published: await read('../../../pages-data/let_me_in.filter'),
  generated: publishFilter(market, fallback).filter,
};

for (const [label, source] of Object.entries(sources)) {
  const { rules } = parseFilter(source);
  const drop = (base: string, itemClass = 'Belts', rarity = 'Unique', sockets = 0) =>
    previewDrop(rules, { base, itemClass, rarity, sockets, itemLevel: 81, areaLevel: 81, gemLevel: 0, stack: 1, quality: 0, waystoneTier: 0, identified: false }).rule;

  await test(label + ': every unique belt uses the largest legal label', () => {
    assert.ok(bases.includes('Heavy Belt') && bases.includes('Utility Belt'));
    const failures: string[] = [];

    for (const base of bases) {
      for (const sockets of [0, 1]) {
        const rule = drop(base, 'Belts', 'Unique', sockets);

        if (!rule.header.startsWith('Show') || command(rule, 'SetFontSize') !== '45')
          failures.push(base + ' (' + sockets + ' sockets): ' + rule.header + ', size ' + command(rule, 'SetFontSize'));
      }
    }

    assert.deepEqual(failures, []);
  });

  await test(label + ': other rarities and other uniques retain their styles', () => {
    for (const rarity of ['Normal', 'Magic', 'Rare'])
      assert.notEqual(command(drop('Utility Belt', 'Belts', rarity), 'SetFontSize'), '45');

    const ring = drop('Future Ring', 'Rings');
    assert.equal(command(ring, 'SetFontSize'), '36');
    assert.equal(command(ring, 'SetBorderColor'), '200 96 50 255');
    const belt = drop('Future Belt');
    assert.equal(command(belt, 'SetBorderColor'), '255 74 74 255');
    assert.equal(command(belt, 'PlayAlertSound'), '2 100');
    assert.equal(command(belt, 'MinimapIcon'), '1 Orange Star');
  });
}
