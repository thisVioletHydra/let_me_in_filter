import { poolActions, styleFamily } from './pool-style.ts';
import { renderFilter } from './render.ts';
import { command, parseFilter, tags } from './studio.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

await test('trade styles distinguish items even within the same price tier', () => {
  const { filter: source } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00Z',
    quotes: [
      { name: 'Iron Rune', category: 'Runes', divines: 1 },
      { name: "Farrul's Rune of the Hunt", category: 'Runes', divines: 1 },
      { name: 'Ancient Rune of Control', category: 'Runes', divines: 1 },
    ],
  }, '');
  const runes = parseFilter(source).rules.filter((rule) => rule.header.endsWith('| Runes'));
  assert.equal(runes.length, 3);
  assert.equal(new Set(runes.map((rule) => command(rule, 'SetBorderColor'))).size, 3);
  assert.ok(runes.every((rule) => tags(rule, 'BaseType').length === 1 && command(rule, 'SetTextColor')));
});

await test('league palettes retain their own marker shapes', () => {
  const colors = (pool: string) => poolActions(pool, 'A').filter((line) => line.startsWith('Set'));
  assert.deepEqual(colors('Idols'), colors('Ritual'));
  assert.deepEqual(colors('Runes'), colors('Expedition'));
  assert.ok(poolActions('Verisium', 'F').includes('MinimapIcon 2 Blue Kite'));
  assert.equal(styleFamily('Ritual', "Medved's Saga"), 'Expedition');
  assert.equal(styleFamily('Fragments', 'Shattered Triskelion'), 'Expedition');
  assert.equal(styleFamily('Fragments', "Xesht's Reliquary Key"), 'Reliquary');
});
