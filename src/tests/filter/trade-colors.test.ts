import { poolActions, styleFamily } from '../../filter/render/pool-style.ts';
import { renderFilter } from '../../filter/render/render.ts';
import { command, parseFilter, tags } from '../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

await test('trade styles distinguish items even within the same price tier', () => {
  const { filter: source } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [
      { name: 'Iron Rune', category: 'Runes', divines: 0.3 },
      { name: "Farrul's Rune of the Hunt", category: 'Runes', divines: 0.3 },
      { name: 'Ancient Rune of Control', category: 'Runes', divines: 0.3 },
    ],
  }, '');
  const runes = parseFilter(source).rules.filter((rule) => rule.header.endsWith('| Runes'));
  assert.equal(runes.length, 3);
  assert.equal(new Set(runes.map((rule) => command(rule, 'SetBorderColor'))).size, 3);
  assert.ok(runes.every((rule) => tags(rule, 'BaseType').length === 1 && command(rule, 'SetTextColor')));
});

await test('the S series looks the same in every mechanic', () => {
  const { filter: source } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [
      { name: 'Divine Orb', category: 'Currency', divines: 1 },
      { name: "Medved's Felling", category: 'LineageSupportGems', divines: 7.6 },
      { name: 'Perfect Iron Rune', category: 'Runes', divines: 1 },
      { name: 'Iron Rune', category: 'Runes', divines: 0.01 },
      { name: 'Desert Rune', category: 'Runes', divines: 0.02 },
    ],
  }, '');
  const rules = parseFilter(source).rules;
  const border = (name: string) => command(rules.find((rule) => tags(rule, 'BaseType').includes(name))!, 'SetBorderColor');
  assert.equal(border('Divine Orb'), '255 44 0 255');
  assert.equal(border('Perfect Iron Rune'), '255 44 0 255');
  // No exceptions: every rule of an S-series tier carries exactly the same actions, whatever it matches.
  assert.equal(border("Medved's Felling"), '0 92 255 255');

  for (const tier of ['SSS', 'SS', 'S']) {
    const looks = rules.filter((rule) => rule.header.startsWith(`Show # Market tier ${tier} `) || rule.header === `Show # Market tier ${tier}`)
      .map((rule) => rule.lines.filter((line) => /^\s*(?:Set|Play|Minimap)/u.test(line)).join('\n'));
    assert.ok(new Set(looks).size <= 1, `tier ${tier} looks differently between rules`);
    assert.ok(looks.every((look) => look.includes('SetFontSize 45')), `tier ${tier} must use size 45`);
  }

  assert.notEqual(border('Iron Rune'), '255 44 0 255');
});

await test('league palettes retain their own marker shapes', () => {
  const colors = (pool: string) => poolActions(pool, 'A').filter((line) => line.startsWith('Set'));
  assert.notDeepEqual(colors('Idols'), colors('Ritual'));
  assert.deepEqual(colors('Runes'), colors('Expedition'));
  assert.ok(poolActions('Verisium', 'F').includes('MinimapIcon 2 Blue Kite'));
  assert.equal(styleFamily('Ritual', "Medved's Saga"), 'Expedition');
  assert.equal(styleFamily('Fragments', 'Shattered Triskelion'), 'Expedition');
  assert.equal(styleFamily('Fragments', "Xesht's Reliquary Key"), 'Reliquary');
});

await test('basic currency is not repeated by unreachable market rules', () => {
  const { filter: source } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [
      { name: 'Exalted Orb', category: 'Currency', divines: 0.004 },
      { name: 'Regal Orb', category: 'Currency', divines: 0.001 },
      { name: 'Divine Orb', category: 'Currency', divines: 1 },
    ],
  }, '');
  const rules = parseFilter(source).rules;
  const marketNames = rules.filter((rule) => rule.header.includes('Market tier')).flatMap((rule) => tags(rule, 'BaseType'));
  assert.ok(rules.some((rule) => rule.header.includes('Basic currency') && tags(rule, 'BaseType').includes('Exalted Orb')));
  assert.ok(!marketNames.includes('Exalted Orb'));
  assert.ok(!marketNames.includes('Regal Orb'));
  assert.ok(marketNames.includes('Divine Orb'));
});

await test('top currency tiers read pink, blue and red on white', () => {
  const { filter: source } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [
      { name: 'Mirror of Kalandra', category: 'Currency', divines: 838 },
      { name: 'Fracturing Orb', category: 'Currency', divines: 4 },
      { name: 'Divine Orb', category: 'Currency', divines: 1 },
    ],
  }, '');
  const borders = new Map(parseFilter(source).rules
    .filter((rule) => rule.header.startsWith('Show # Market tier '))
    .map((rule) => [rule.header.split(' ')[4], command(rule, 'SetBorderColor')]));
  assert.equal(borders.get('SSS'), '255 0 255 255');
  assert.equal(borders.get('SS'), '0 92 255 255');
  assert.equal(borders.get('S'), '255 44 0 255');
});
