import assert from 'node:assert/strict';
import test from 'node:test';

import { jewelRegex } from '#studio/jewel-regex';

// Поиск в игре: группы в кавычках должны совпасть все, каждая по любой строке предмета.
function found(query: string, lines: string[]): boolean {
  return [...query.matchAll(/"([^"]+)"/gu)].every(([, group]) => lines.some(line => new RegExp(group, 'iu').test(line)));
}

const { attack, spell } = jewelRegex('EN');
const hit = (lines: string[]) => found(attack, lines) || found(spell, lines);

test('jewel regex fits the game search box', () => {
  for (const query of Object.values(jewelRegex('RU')).concat(attack, spell))
    assert.ok(query.length <= 250, query);
});

test('jewel regex keeps speed pairs', () => {
  assert.ok(hit(['Jewel', '3% increased Attack Speed', '15% increased Critical Damage Bonus']));
  assert.ok(hit(['Jewel', '3% increased Cast Speed', '10% increased Spell Damage']));
});

test('jewel regex skips the cheap Sapphire from the price check', () => {
  assert.ok(!hit(['Jewel', '+1% to Maximum Cold Resistance', 'Triggered Spells deal 16% increased Spell Damage']));
});

test('jewel regex skips rings and amulets', () => {
  assert.ok(!hit(['Ring', '10% increased Cast Speed', '20% increased Spell Damage']));
});
