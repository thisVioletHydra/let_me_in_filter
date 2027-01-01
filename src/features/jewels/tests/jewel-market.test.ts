import { jewelMarket, marketDay, marketLeague, priceKind, marketForJewel } from '../data/jewel-market.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const bases = ['ruby', 'emerald', 'sapphire', 'diamond'] as const;

test('market evidence is a dated listing snapshot, not confirmed sales', () => {
  assert.equal(marketDay, '2027-01-01');
  assert.equal(marketLeague, 'Conquerors of Wraeclast');
  assert.equal(priceKind, 'last-ask');
});

test('market examples are base-specific, finite last asking prices from 1 to 5 Divine', () => {
  assert.deepEqual(Object.keys(jewelMarket).sort(), [...bases].sort());

  let exampleCount = 0;

  for (const base of bases) {
    const data = jewelMarket[base];
    const link = new URL(data.sourceUrl);

    assert.equal(link.protocol, 'https:');
    assert.equal(link.hostname, 'poe2fun.com');
    assert.match(link.pathname, /gearHistory\/jewels/i);
    assert.ok(Number.isInteger(data.total) && data.total >= 0);
    assert.ok(Number.isInteger(data.budgetCount) && data.budgetCount >= data.examples.length && data.budgetCount <= data.total);

    for (const example of data.examples) {
      assert.ok(example.name.trim());
      assert.ok(Number.isFinite(example.lastAskDivine) && example.lastAskDivine >= 1 && example.lastAskDivine <= 5);
      assert.ok(Number.isInteger(example.itemLevel) && example.itemLevel > 0);
      assert.ok(example.mods.length > 0 && example.mods.every(mod => mod.trim()));
      exampleCount++;
    }
  }

  assert.ok(exampleCount > 0, 'No actual market examples');
});

test('selection never borrows another colour or league as verified evidence', () => {
  for (const base of bases) {
    const selected = marketForJewel(base, marketLeague);

    if (jewelMarket[base].examples.length)
      assert.deepEqual(selected, jewelMarket[base]);
    else
      assert.ok(selected === undefined || selected.examples.length === 0);
  }

  assert.equal(marketForJewel('unrecognized-base', marketLeague), undefined);
  assert.equal(marketForJewel('sapphire', 'Standard'), undefined);
  assert.equal(marketForJewel('time-lost-sapphire', marketLeague), undefined);
});

test('UI describes last asking prices with explicit non-sale warning and no automatic market requests', async () => {
  const vue = await fsPromises.readFile(new URL('../Jewels.vue', import.meta.url), 'utf8');

  assert.match(vue, /(?:не подтверждённые продажи|не подтверждение продажи)/i);
  assert.match(vue, /not confirmed sales|not a confirmed sale/i);
  assert.match(vue, /jewel\.id/);
  assert.match(vue, /marketDay/);
  assert.match(vue, /marketLeague/);
  assert.match(vue, /lastAskDivine/);
  assert.doesNotMatch(vue, /\b(?:fetch|XMLHttpRequest)\s*\(/);
  assert.doesNotMatch(vue, /(?:axios|https?):[^\n]*\.get\(/i);
});
