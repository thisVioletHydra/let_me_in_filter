import assert from 'node:assert/strict';
import test from 'node:test';

import { makeEconomy } from '#studio/studio-economy';
import { tierFor, tierQuotes } from './market-tiers.ts';

await test('shares tier boundaries with the filter and uses one conservative quote per item and gem level', () => {
  assert.equal(tierFor(1), 'SS');
  assert.equal(tierFor(0.2), 'S');
  assert.equal(tierFor(0.199), 'A');
  assert.deepEqual(tierQuotes([
    { name: 'Uncut Skill Gem', divines: 1, gemLevel: 19 },
    { name: 'Uncut Skill Gem', divines: 0.2, gemLevel: 19 },
    { name: 'Uncut Skill Gem', divines: 4, gemLevel: 20 },
    { name: 'Scroll of Wisdom', divines: 0.001 },
  ]), [
    { name: 'Uncut Skill Gem', divines: 0.2, gemLevel: 19 },
    { name: 'Uncut Skill Gem', divines: 4, gemLevel: 20 },
  ]);
});

await test('converts Divine to whole currency units and reports the median of the tier', () => {
  const economy = makeEconomy({
    league: 'Test', fetchedAt: '2026-12-16T00:00:00.000Z', referenceCurrency: 'chaos',
    quotes: [
      { name: 'Mirror of Kalandra', divines: 830 },
      { name: 'Chaos Orb', divines: 0.025 },
      { name: 'Exalted Orb', divines: 0.005 },
      { name: 'First item', divines: 0.2 },
      { name: 'Second item', divines: 0.4 },
      { name: 'Third item', divines: 0.8 },
    ],
  });
  assert.equal(economy.mirror, 830);
  assert.equal(economy.preferred, 'Chaos');
  assert.equal(1 / (economy.rates.Chaos ?? Number.NaN), 40);
  assert.equal(1 / (economy.rates.Exalted ?? Number.NaN), 200);
  assert.deepEqual(economy.bands.find((band) => band.tier === 'S'), {
    tier: 'S', total: 3, low: 0.2, high: 0.8, median: 0.4,
  });
});
