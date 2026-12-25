import { askingPrice, parseKulemak, tradeLink } from '../../studio/rings/kulemak-import.ts';
import { mods } from '../../studio/rings/kulemak.ts';

import data from '../../data/kulemak-stats.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';

const stats = new Map(Object.entries(data.stats));
const groups = new Map(Object.entries(data.groups));

test('parse every Kulemak group in both locales, including hybrid properties', () => {
  for (const mod of mods) {
    for (const locale of ['en', 'ru'] as const) {
      const lines = groups.get(String(mod.id))?.map(key => stats.get(key)?.[locale].replaceAll('#', '12'));
      const title = locale === 'en' ? 'Grip of Kulemak' : 'Хватка Кулемака';
      const result = parseKulemak([title, '--------', ...lines ?? []].join('\r\n'));
      assert.deepEqual(result.found, [mod], title + ' ' + mod.id);
      assert.deepEqual(result.unmatched, []);
    }
  }
});

test('advanced clipboard and two-line mods count as four slots, not five', () => {
  const result = parseKulemak(`Item Class: Rings
Rarity: Unique
Grip of Kulemak
Abyssal Signet
--------
Requirements:
Level: 40
--------
Item Level: 82
--------
Inflict Abyssal Wasting on Hit (implicit)
25% reduced Light Radius
22% reduced Presence Area of Effect
{ Unique Modifier }
35(25-40)% increased Critical Hit Chance
Gain Onslaught for 4 seconds when a Minion Dies
You and Allies in your Presence have 9% increased Attack Speed
You and Allies in your Presence have 10% increased Attack Speed
Abyssal Wasting you inflict also gives targets 10% chance to explode on death,
dealing a tenth of their life as Physical Damage`);
  assert.equal(result.message, '');
  assert.deepEqual(result.unmatched, []);
  assert.deepEqual(result.found.map(mod => mod.id).sort(), [33, 40, 75, 91]);
  assert.equal(result.rolls.get(40)?.[0], '35% increased Critical Hit Chance');
  const url = new URL(tradeLink(result.found, 'Test'));
  assert.ok(url.searchParams.get('q')?.includes('explicit.stat_3134931479'));
});

test('unknown lines never silently become a price estimate', () => {
  assert.ok(parseKulemak('Gold Ring').message);
  assert.deepEqual(parseKulemak('Хватка Кулемака\nПечатка Бездны\nНовый мод').unmatched, ['Новый мод']);
  assert.equal(askingPrice('1 2'), undefined);
  assert.equal(askingPrice('0,4 1 3 100'), 2);
});

test('reject a fifth distinct modifier', () => {
  const lines = mods.slice(0, 5).flatMap(mod => groups.get(String(mod.id))?.map(key => stats.get(key)?.en) ?? []);
  assert.match(parseKulemak(['Grip of Kulemak', ...lines].join('\n')).message, /больше четырёх/u);
});

test('parse a wrapped Onslaught line and hybrid cast speed from the game', () => {
  const result = parseKulemak(`Rarity: Unique
Grip of Kulemak
Abyssal Signet
--------
Quality (Caster Modifiers): +20% (augmented)
--------
Item Level: 82
--------
Inflict Abyssal Wasting on Hit (implicit)
--------
28% reduced Presence Area of Effect
26% reduced Light Radius
Targets affected by Abyssal Wasting you inflict are Debilitated
Abyssal Wasting you inflict also prevents targets from inflicting Elemental Ailments
20% chance to gain Onslaught for 3 seconds when you kill an
 enemy affected by Abyssal Wasting
Gain Arcane Surge when a Minion Dies
You and Allies in your Presence have 14% increased Cast Speed`);
  assert.equal(result.message, '');
  assert.deepEqual(result.unmatched, []);
  assert.equal(result.found.length, 4);
  assert.equal([...result.rolls.values()].flat().length, 5);
});
