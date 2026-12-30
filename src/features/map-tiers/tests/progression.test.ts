import { previewDrop } from '../../../shared/studio/drop-preview.ts';
import { parseFilter } from '../../../filter/core/studio.ts';
import { renderFilter } from '../../../filter/render/render.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const fallback = await fsPromises.readFile(new URL('../../../filter/data/originFilter.filter', import.meta.url), 'utf8');
const currencies = ['Vaal Orb', 'Orb of Alchemy', 'Exalted Orb', 'Greater Exalted Orb'];

test('Vaal, Alchemy, Exalted and Greater Exalted remain visible with missing, cheap and expensive quotes', () => {
  for (const divines of [0, 0.001, 0.008, 0.015, 1]) {
    const { filter: renderedFilter } = renderFilter({
      league: 'Test',
      fetchedAt: '2026-12-19T00:00:00Z',
      quotes: divines ? currencies.map((name) => ({ name, category: 'Currency', divines })) : [],
    }, fallback);
    const { rules } = parseFilter(renderedFilter);

    for (const base of currencies) {
      for (let areaLevel = 1; areaLevel <= 100; areaLevel++) {
        const { rule } = previewDrop(rules, {
          base,
          areaLevel,
          itemClass: 'Stackable Currency',
          rarity: 'Normal',
          itemLevel: areaLevel,
          stack: 1,
          gemLevel: 0,
          waystoneTier: 0,
          quality: 0,
          sockets: 0,
          identified: true,
        });
        assert.match(rule.header, /^Show/u, `${base} at level ${areaLevel}, price ${divines}`);
      }
    }
  }
});

test('Alchemy and Exalted wear the colours of Chaos Orb', () => {
  const { filter: renderedFilter } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-19T00:00:00Z',
    quotes: ['Chaos Orb', ...currencies].map((name) => ({ name, category: 'Currency', divines: name === 'Chaos Orb' ? 0.1 : 0.001 })),
  }, fallback);
  const { rules } = parseFilter(renderedFilter);
  const colors = (base: string): string[] => previewDrop(rules, { base, areaLevel: 80, itemClass: 'Stackable Currency', rarity: 'Normal', itemLevel: 80, stack: 1, gemLevel: 0, waystoneTier: 0, quality: 0, sockets: 0, identified: true }).rule.lines.filter((line) => /Set(?:Text|Border|Background)Color/u.test(line)).map((line) => line.trim());

  assert.equal(colors('Chaos Orb').length, 3);
  assert.deepEqual(colors('Exalted Orb'), colors('Chaos Orb'));
  assert.deepEqual(colors('Orb of Alchemy'), colors('Chaos Orb'));
});

test('Vaal Orb sounds like Chaos Orb at any Chaos price', () => {
  for (const divines of [0.001, 0.1, 1]) {
    const { filter: renderedFilter } = renderFilter({
      league: 'Test',
      fetchedAt: '2026-12-19T00:00:00Z',
      quotes: [{ name: 'Chaos Orb', category: 'Currency', divines }],
    }, fallback);
    const { rules } = parseFilter(renderedFilter);
    const sound = (base: string): string[] => previewDrop(rules, { base, areaLevel: 80, itemClass: 'Stackable Currency', rarity: 'Normal', itemLevel: 80, stack: 1, gemLevel: 0, waystoneTier: 0, quality: 0, sockets: 0, identified: true })
      .rule.lines.filter((line) => line.includes('PlayAlertSound')).map((line) => line.trim());

    assert.deepEqual(sound('Vaal Orb'), sound('Chaos Orb'), `price ${divines}`);
  }
});

test('lineage support gems stay visible however cheap they are', () => {
  const { filter: renderedFilter } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-19T00:00:00Z',
    quotes: [
      { name: 'Arakaali\'s Lust', category: 'LineageSupportGems', divines: 0.0001 },
      { name: 'Ahn\'s Citadel', category: 'LineageSupportGems', divines: 10 },
    ],
  }, fallback);

  assert.doesNotMatch(renderedFilter, /^Hide # [^\n]*LineageSupportGems/mu);
});
