import { displayPrice } from '#market/economy';
import { exchangeQuotes, keepMissing, readMarket } from '#market/snapshot';
import { renderFilter } from '../../filter/render/render.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('normalizes exchange rates and preserves the base and level of uncut gems', () => {
  const quotes = exchangeQuotes({
    core: { primary: 'exalted', rates: { divine: 0.01 } },
    items: [
      { id: 'gem', name: 'Uncut Skill Gem (Level 20)' },
      { id: 'removed', name: 'Perfect Vision Rune' },
      { id: 'flux', name: 'Thaumaturgic Flux (Level 20)' },
    ],
    lines: [
      { id: 'gem', primaryValue: 10 },
      { id: 'removed', primaryValue: 40 },
      { id: 'flux', primaryValue: 100 },
    ],
  }, 'UncutGems');
  assert.deepEqual(quotes, [
    { name: 'Uncut Skill Gem', gemLevel: 20, divines: 0.1, category: 'UncutGems' },
    { name: 'Thaumaturgic Flux (Level 20)', divines: 1, category: 'UncutGems' },
  ]);
});

test('rejects invalid market data before rendering', () => {
  assert.throws(() => exchangeQuotes({ items: [], lines: [] }, 'Currency'), /exchange response/);
  assert.throws(() => readMarket({
    league: 'Standard',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [{ name: 'Invalid"\nHide', divines: 1 }],
  }), /Invalid quote/);
});

test('renders exact matches, deduplicates by base and gem level, and preserves static rules', () => {
  const { filter: renderedFilter, items } = renderFilter({
    league: 'Standard',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [
      { name: 'Uncut Skill Gem', gemLevel: 20, divines: 1 },
      { name: 'Uncut Skill Gem', gemLevel: 19, divines: 0.005 },
      { name: 'Orb of Annulment', divines: 0.2 },
      { name: 'Orb of Annulment', divines: 0.1 },
      { name: 'Scroll of Wisdom', divines: 0.001 },
    ],
  }, 'Hide\nBaseType == "Scroll of Wisdom"\nAreaLevel >= 65\n');

  assert.equal(items, 3);
  assert.match(renderedFilter, /Show # Market tier S\nBaseType "Uncut Skill Gem"\nGemLevel == 20/u);
  assert.match(renderedFilter, /Show # Market tier E\nBaseType "Uncut Skill Gem"\nGemLevel == 19/u);
  assert.match(renderedFilter, /Show # Market tier B\nBaseType == "Orb of Annulment"/u);
  assert.equal(renderedFilter.match(/Scroll of Wisdom/gu)?.length, 1);
});

test('ranks each mechanic independently and promotes valuable Verisium stacks', () => {
  const market = readMarket({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00.000Z',
    quotes: [
      { name: 'Verisium', divines: 0.01, category: 'Verisium' },
      { name: 'Liquid Verisium', divines: 0.03, category: 'Verisium' },
      { name: 'Exceptional Verisium', divines: 0.06, category: 'Verisium' },
      { name: 'Omen of Gambling', divines: 0.01, category: 'Ritual' },
      { name: 'Omen of Answered Prayers', divines: 0.01, category: 'Ritual' },
      { name: 'An Audience with the King', divines: 0.06, category: 'Ritual' },
    ],
  });
  const { filter: renderedFilter } = renderFilter(market, '');

  assert.match(renderedFilter, /Market tier A \| Ritual\nBaseType == "An Audience with the King"/u);
  assert.match(renderedFilter, /Market tier B \| Verisium\nBaseType == "Exceptional Verisium"/u);
  assert.match(renderedFilter, /Market tier SS \| Verisium\nBaseType == "Verisium"\nStackSize >= 220/u);
});

test('catalog chooses currency before rounding at Chaos and Divine boundaries', () => {
  const rates = { Chaos: 0.05, Exalted: 0.004, Divine: 1 };
  assert.deepEqual(displayPrice(0.004, rates), { amount: 1, unit: 'Exalted' });
  assert.equal(displayPrice(0.04999, rates)?.unit, 'Exalted');
  assert.deepEqual(displayPrice(0.05, rates), { amount: 1, unit: 'Chaos' });
  assert.equal(displayPrice(0.99999, rates)?.unit, 'Chaos');
  assert.deepEqual(displayPrice(1, rates), { amount: 1, unit: 'Divine' });
  assert.equal(displayPrice(undefined, rates), undefined);
});

test('an item missing from today\'s market keeps its last known price', () => {
  const previous = { league: 'A', fetchedAt: '2026-12-18T00:00:00Z', quotes: [{ name: 'Mark of Silas', category: 'Currency', divines: 400 }] };
  const today = { league: 'A', fetchedAt: '2026-12-19T00:00:00Z', quotes: [{ name: 'Divine Orb', category: 'Currency', divines: 1 }] };

  assert.deepEqual(keepMissing(today, previous).quotes.map(({ name }) => name), ['Divine Orb', 'Mark of Silas']);
  assert.equal(keepMissing({ ...today, league: 'B' }, previous).quotes.length, 1);
});
