import { jewelRegex } from '#studio/guides/jewel-regex';

import assert from 'node:assert/strict';
import test from 'node:test';

// Поиск в игре: группы в кавычках должны совпасть все, каждая по любой строке предмета.
function found(query: string, lines: string[]): boolean {
  return [...query.matchAll(/"([^"]+)"/gu)].every(([, group]) => lines.some(line => new RegExp(group, 'iu').test(line)));
}

const query = jewelRegex('EN');
const hit = (lines: string[]) => found(query, lines);

test('jewel regex fits the game search box', () => {
  for (const line of [query, jewelRegex('RU')])
    assert.ok(line.length <= 250, line);
});

test('jewel regex keeps pairs that sell', () => {
  assert.ok(hit(['Jewel', '3% increased Attack Speed', '15% increased Critical Damage Bonus']));
  assert.ok(hit(['Jewel', '3% increased Cast Speed', '10% increased Spell Damage']));
  assert.ok(hit(['Jewel', '15% increased maximum Energy Shield', '14% increased Critical Damage Bonus']));
  assert.ok(hit(['Jewel', 'Recover 2% of maximum Mana on Kill', '6% of Damage is taken from Mana before Life']));
});

test('jewel regex skips a single popular mod', () => {
  for (const mod of ['3% increased Attack Speed', '3% increased Cast Speed', '15% increased maximum Energy Shield', 'Recover 2% of maximum Mana on Kill', '14% increased Critical Damage Bonus', '10% increased Elemental Damage', '6% of Damage is taken from Mana before Life'])
    assert.ok(!hit(['Jewel', mod]), mod);
});

test('jewel regex skips the cheap Sapphire from the price check', () => {
  assert.ok(!hit(['Jewel', '+1% to Maximum Cold Resistance', 'Triggered Spells deal 16% increased Spell Damage']));
});

test('jewel regex skips rings and amulets', () => {
  assert.ok(!hit(['Ring', '10% increased Cast Speed', '20% increased Spell Damage']));
});
