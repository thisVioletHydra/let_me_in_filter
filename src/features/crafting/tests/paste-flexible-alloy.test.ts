// Bare trade lines identify an alloy but cannot identify its side when both are available.
import type { CraftData } from '../sim/data.ts';
import type { Pasted } from '../sim/paste.ts';

import { parseItem } from '../sim/paste.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;
const hybrid = ['Gain 10% of Elemental Damage as Extra Cold Damage', '30% increased Cast Speed'];
const parse = (base: string, lines: string[]) => parseItem(data, [base, 'Item Level: 33', ...lines].join('\n')) as Pasted;

void test('PoE2DB confirms Transcendent Alloy is a fixed cast speed suffix', () => {
  const result = parse('Voodoo Focus', hybrid);
  assert.equal(result.item.mods.length, 1);
  assert.equal(result.item.mods[0]?.affix, 's');
  assert.equal(result.item.mods[0]?.group, 'IncreasedCastSpeed');
  assert.deepEqual(result.unknown, []);
});

void test('an alloy for foci and wands is not imported into boots', () => {
  const result = parse('Luxurious Slippers', hybrid);
  assert.ok(result.unknown.includes(hybrid[0]!));
  assert.ok(!result.item.mods.some(mod => mod.crafted && mod.group === 'IncreasedCastSpeed'));
});

void test('an above-level spell crit does not imply a particular crafting history', () => {
  const result = parse('Voodoo Focus', ['49% increased Critical Hit Chance for Spells']);
  assert.deepEqual(result.unknown, []);
  assert.deepEqual(result.item.mods[0]?.origin, []);
  assert.equal(result.item.level, 33);
});
