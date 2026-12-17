import { findItemQuote, makeEconomy } from '#market/economy';
import { marketPools, pooledTier, tierQuotes } from '#market/tiers';

import assert from 'node:assert/strict';
import test from 'node:test';

await test('shares tier boundaries with the filter and uses one conservative quote per item and gem level', () => {
  const currency = marketPools([{ name: 'Divine Orb', divines: 1 }]).get('Currency');
  assert.ok(currency);
  assert.equal(pooledTier(838, currency.cutoffs), 'SSS');
  assert.equal(pooledTier(10.9, currency.cutoffs), 'SS');
  assert.equal(pooledTier(2.2, currency.cutoffs), 'SS');
  assert.equal(pooledTier(1, currency.cutoffs), 'S');
  assert.equal(pooledTier(0.45, currency.cutoffs), 'S');
  assert.equal(pooledTier(0.449, currency.cutoffs), 'A');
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
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00.000Z',
    referenceCurrency: 'chaos',
    quotes: [
      { name: 'Mirror of Kalandra', divines: 830 },
      { name: 'Chaos Orb', divines: 0.025 },
      { name: 'Exalted Orb', divines: 0.005 },
      { name: 'First item', divines: 0.45 },
      { name: 'Second item', divines: 0.9 },
      { name: 'Third item', divines: 1.8 },
    ],
  });
  assert.equal(economy.mirror, 830);
  assert.equal(economy.preferred, 'Chaos');
  assert.equal(1 / (economy.rates.Chaos ?? Number.NaN), 40);
  assert.equal(1 / (economy.rates.Exalted ?? Number.NaN), 200);
  const band = economy.pools.get('Currency')?.find(({ tier }) => tier === 'S');
  assert.deepEqual({ ...band, mean: undefined }, {
    tier: 'S',
    from: 0.45,
    to: 2.2,
    total: 3,
    low: 0.45,
    high: 1.8,
    median: 0.9,
    mean: undefined,
  });
  assert.ok(Math.abs((band?.mean ?? 0) - 1.05) < 1e-9);
  assert.deepEqual(economy.scales.get('Currency'), { kind: 'currency' });
});

await test('the item preview uses the cheapest quote for the exact gem level', () => {
  const name = 'Uncut Skill Gem';
  const quotes = [
    { name, divines: 0.1, gemLevel: 19 },
    { name, divines: 0.4, gemLevel: 20 },
    { name, divines: 0.3, gemLevel: 20 },
  ];

  assert.equal(findItemQuote({ quotes, name, gemLevel: 20 }), quotes[2]);
  assert.equal(findItemQuote({ quotes, name, gemLevel: undefined }), undefined);
});

await test('currency families share fixed price thresholds across the filter and price dialog', () => {
  const names = ['Divine Orb', 'Orb of Alchemy', 'Regal Orb', 'Fracturing Orb', 'Armourer\'s Scrap', 'Lesser Jeweller\'s Orb', 'Vaal Orb', 'Regal Shard', 'Cryptic Key'];
  const pools = marketPools(names.map((name) => ({ name, category: 'Currency', divines: 1 })));
  assert.deepEqual([...pools.keys()], ['Currency', 'Crafting', 'Quality', 'Sockets', 'Vaal', 'Shards', 'Keys']);

  for (const pool of pools.values())
    assert.equal(pooledTier(1, pool.cutoffs), 'S');
});
