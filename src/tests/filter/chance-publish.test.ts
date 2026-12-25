import { readMarket } from '#market/snapshot';
import { recipes, selectedBases, topPrice } from '../../studio/rules/chance-preset.ts';
import { previewDrop } from '../../studio/preview/drop-preview.ts';
import { publishFilter } from '../../filter/render/publish.ts';
import { parseFilter } from '../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('the published filter hides exactly the chance bases the site leaves unchecked', async () => {
  const read = (path: string): Promise<string> => fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
  const [market, fallback] = await Promise.all([read('../../../pages-data/market.json'), read('../../filter/data/originFilter.filter')]);
  const { filter: published } = publishFilter(readMarket(JSON.parse(market)), fallback);
  const { rules } = parseFilter(published);
  const presets = rules.filter(({ header }) => header === 'Hide # Loot Studio chance preset');
  const hidden = presets.flatMap(({ lines }) => lines.filter((line) => line.startsWith('BaseType')))
    .flatMap((line) => [...line.matchAll(/"([^"]+)"/gu)].map(([, base]) => base));
  const unchecked = recipes.map(({ base }) => base).filter((base) => !selectedBases().includes(base));

  assert.equal(presets.length, unchecked.length ? 1 : 0);
  assert.deepEqual(hidden, unchecked);
  assert.deepEqual(unchecked, recipes.map(({ base }) => base).filter((base) => topPrice(base) < 1));

  // A cheap base must not get the chance highlight from any earlier rule either.
  const { rule } = previewDrop(rules, {
    base: 'Intricate Crest Shield',
    areaLevel: 81,
    itemClass: 'Shields',
    rarity: 'Normal',
    itemLevel: 81,
    stack: 1,
    gemLevel: 0,
    waystoneTier: 0,
    quality: 0,
    sockets: 0,
    identified: true,
  });
  assert.equal(rule.header === 'Show # Orb of Chance base', topPrice('Intricate Crest Shield') >= 1);
});
