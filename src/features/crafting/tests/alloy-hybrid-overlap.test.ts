import { affixLimit, apply, contractRefusal, craftData, modText, parseItem, pool, shelf } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const alloy = 'Transcendent Alloy';
const text = `Item Class: Foci
Rarity: Rare
Onslaught Barrier
Tonal Focus
--------
Item Level: 35
Sockets: S
--------
+1 Suffix Modifier allowed (rune)
--------
+39 to maximum Energy Shield (fractured)
19% more Spell Damage
+1 to Level of all Spell Skills
51% increased Critical Hit Chance for Spells
17% increased Cast Speed
29% increased Critical Spell Damage Bonus
+17 to Intelligence`;

function read(copy = text) {
  const parsed = parseItem(craftData, copy);
  assert.ok(typeof parsed !== 'string');
  assert.deepEqual(parsed.unknown, []);

  return parsed.item;
}

void test('owner Focus retains all seven modifiers, fracture and Serle fourth suffix', () => {
  const item = read();
  assert.equal(item.base.name, 'Tonal Focus');
  assert.equal(item.level, 35);
  assert.deepEqual(item.sockets, ["Serle's Triumph"]);
  assert.equal(affixLimit(item, 's'), 4);
  assert.equal(item.mods.length, 7);
  assert.deepEqual(item.mods.filter(mod => mod.fractured).map(mod => modText(item, mod)), ['+39 to maximum Energy Shield']);
  assert.ok(item.mods.some(mod => modText(item, mod) === '+1 to Level of all Spell Skills'));
});

void test('fractured Cast Speed blocks a hybrid alloy before consuming currency or touching any modifier', () => {
  const item = read(text.replace(' (fractured)', '').replace('17% increased Cast Speed', '17% increased Cast Speed (fractured)'));
  const original = structuredClone(item);

  for (const random of [0, .25, .5, .99]) {
    const outcome = apply(craftData, item, alloy, [], () => random);
    assert.equal(outcome.ok, false);
    assert.deepEqual(outcome.used, []);
    assert.deepEqual(outcome.item, original);
    assert.deepEqual(item, original);
  }

  const found = shelf(craftData, item.base.cls, item).find(entry => entry.name === 'Сплавы');
  assert.ok(found?.blocked?.[alloy] || found?.off?.[alloy], 'blocked alloy must be marked on its shelf');
  assert.ok(contractRefusal(craftData, item, alloy), 'engine and preview contract must agree');
});

void test('nonconflicting Focus takes one suffix and never rerolls existing unrelated fractured ES', () => {
  const item = read(text.replace('17% increased Cast Speed\n', ''));
  const before = item.mods.find(mod => mod.fractured)!;
  const result = apply(craftData, item, alloy, [], () => .99);
  assert.ok(result.ok, result.message);
  const hybrid = result.item.mods.find(mod => mod.crafted && mod.text.includes('Extra Cold Damage'))!;
  assert.ok(hybrid);
  assert.equal(hybrid.affix, 's');
  assert.match(modText(result.item, hybrid), /Extra Cold Damage/u);
  assert.match(modText(result.item, hybrid), /increased Cast Speed/u);
  assert.deepEqual(result.item.mods.find(mod => mod.fractured), before);
  assert.ok(!pool(craftData, result.item, 's').some(mod => mod.text.endsWith(' increased Cast Speed')), 'hybrid occupies the same modifier family');
});

void test('ordinary Cast Speed also blocks alloy irrespective of which suffix RNG would remove', () => {
  const item = read();
  const snapshot = structuredClone(item);

  for (const random of [0, .25, .5, .99]) {
    const outcome = apply(craftData, item, alloy, [], () => random);
    assert.equal(outcome.ok, false);
    assert.deepEqual(outcome.used, []);
    assert.deepEqual(outcome.item, snapshot);
  }

  const entry = shelf(craftData, item.base.cls, item).find(row => row.name === 'Сплавы');
  assert.ok(entry?.blocked?.[alloy] || entry?.off?.[alloy]);
});

// The player's advanced clipboard, including all five fractured properties.
const advanced = `Item Class: Foci
Rarity: Rare
Onslaught Barrier
Tonal Focus
--------
Quality: +20% (augmented)
Energy Shield: 78 (augmented)
--------
Requires: Level 26, 33 Int
--------
Sockets: S
--------
Item Level: 35
--------
+1 Suffix Modifier allowed (rune)
--------
{ Fractured Prefix Modifier "Radiating" (Tier: 6) — Energy Shield }
+39(36-41) to maximum Energy Shield
{ Fractured Prefix Modifier "Professor's" (Tier: 2) }
19(18-19)% more Spell Damage
{ Prefix Modifier "Mage's" (Tier: 1) — Caster, Gem }
+1 to Level of all Spell Skills
{ Fractured Suffix Modifier "of Calamity" (Tier: 2) — Caster, Critical }
51(47-53)% increased Critical Hit Chance for Spells
{ Fractured Suffix Modifier "of Expertise" (Tier: 4) — Caster, Speed }
17(16-18)% increased Cast Speed
{ Fractured Suffix Modifier "of Fury" (Tier: 2) — Caster, Critical }
29(25-29)% increased Critical Spell Damage Bonus
{ Suffix Modifier "of the Augur" (Tier: 5) — Attribute }
+17(17-20) to Intelligence
--------
Fractured Item`;

void test('advanced Onslaught Barrier copy retains all five fractures, quality and exact unfractured Mage/Int mods', () => {
  const item = read(advanced);
  assert.equal(item.quality, 20);
  assert.equal(item.level, 35);
  assert.equal(item.mods.length, 7);
  assert.deepEqual(item.sockets, ["Serle's Triumph"]);
  assert.equal(affixLimit(item, 's'), 4);
  assert.deepEqual(item.mods.filter(mod => mod.fractured).map(mod => modText(item, mod)).sort(), [
    '+39 to maximum Energy Shield',
    '17% increased Cast Speed',
    '19% more Spell Damage',
    '29% increased Critical Spell Damage Bonus',
    '51% increased Critical Hit Chance for Spells',
  ]);
  assert.deepEqual(item.mods.filter(mod => !mod.fractured).map(mod => modText(item, mod)).sort(), [
    '+1 to Level of all Spell Skills',
    '+17 to Intelligence',
  ]);
});

void test('advanced five-fracture item cannot lose its only removable suffix to a conflicting hybrid', () => {
  const item = read(advanced);
  const before = structuredClone(item);

  for (const random of [0, .25, .5, .99]) {
    const result = apply(craftData, item, alloy, [], () => random);
    assert.equal(result.ok, false);
    assert.deepEqual(result.item, before);
    assert.deepEqual(result.used, []);
    assert.deepEqual(item, before);
  }
});
