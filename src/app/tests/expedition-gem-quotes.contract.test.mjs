import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const read = async name => JSON.parse(await fsPromises.readFile(new URL(`../../../pages-data/${name}.json`, import.meta.url), 'utf8'));
const catalog = await read('expedition-runes');
const prices = await read('expedition-gems');
const names = new Set(catalog.recipes.map(row => row[1]));
const supports = new Set(['Concussive Runes', 'Fist Of Kalguur', 'Healing Runes', 'Runeforged Blades', 'Runic Extraction', 'Runic Infusion', 'Scouring Flame']);
const activeCohort = 'standard~level-20+quality-0-19+sockets-2-4+runeforged';
const sourceBase = 'https://www.poeoverlay.com/market-history/poe2/conquerors-of-wraeclast';

test('supplemental prices have exact catalog keys, legitimate categories, source and bounded freshness', () => {
  assert.equal(prices.league, 'Conquerors of Wraeclast');
  assert.equal(prices.statistic, 'P25 asking price (listings, not sales)');
  assert.ok(prices.expiresAt > prices.observedAt && prices.expiresAt - prices.observedAt <= 172800);
  const seen = new Set();

  for (const quote of prices.quotes) {
    assert.ok(names.has(quote.key));
    assert.ok(seen.has(quote.key) === false);
    seen.add(quote.key);
    const active = quote.key.endsWith(' (Level 20)');
    const base = quote.key.replace(/ \(Level 20\)$/u, '');
    const category = active ? 'skill-gems' : 'support-gems';
    assert.ok(active ? names.has(base) && /\b(?:Orb|Gem|Flux)\b/u.test(base) === false : supports.has(base));
    assert.equal(quote.cohort, active ? activeCohort : 'runeforged');
    const slug = base.toLowerCase().replaceAll(' ', '-');
    assert.equal(quote.source, `${sourceBase}/${category}/${slug}/cohort/${active ? activeCohort : 'standard~runeforged'}`);
    assert.ok(['Chaos Orb', 'Exalted Orb', 'Divine Orb'].includes(quote.unit));
    assert.ok(Number.isFinite(quote.amount) && quote.amount > 0);
    assert.ok(Number.isInteger(quote.listings) && quote.listings > 0);
    assert.ok(Number.isInteger(quote.observedAt) && Number.isInteger(quote.expiresAt));
    assert.ok(quote.expiresAt > quote.observedAt && quote.expiresAt - quote.observedAt <= 172800);
    // Never extend a listing observed before the snapshot date.
    assert.ok(quote.observedAt <= prices.observedAt && quote.expiresAt <= prices.expiresAt);
  }

  if (prices.date === '2027-01-01') {
    assert.equal(prices.quotes.filter(q => q.cohort === activeCohort).length, 22);
    assert.equal(prices.quotes.filter(q => q.cohort === 'runeforged').length, 7);
  }
});
