import type { Item, Plan, Preset, Random } from '../sim/index.ts';

import { apply, brick, craftData as data, make, newItem, pool, presetItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import presets from '../data/craft-presets.json' with { type: 'json' };

const base = data.bases.find(entry => entry.name === 'Voodoo Focus')!;
const thread = 'Sanguar Thread';
const bench = 'Reforging Bench';
const sourceText = [
  '+1 to Level of all Spell Skills',
  '(20-24)% increased Critical Spell Damage Bonus',
  '(43-55)% increased Energy Shield',
  '(16-17)% more Spell Damage',
];
const targets = [
  ['CriticalStrikeMultiplier', '(25-29)% increased Critical Spell Damage Bonus', 25, 29, 44],
  ['DefencesPercent', '(56-67)% increased Energy Shield', 56, 67, 46],
  ['WeaponCasterDamagePrefix', '(18-19)% more Spell Damage', 18, 19, 40],
  ['SpellCriticalStrikeChanceIncrease', '(54-59)% increased Critical Hit Chance for Spells', 54, 59, 59],
] as const;

function prepare(level = 35) {
  const magic: Item = { ...newItem(base, level), rarity: 'magic' };

  for (const text of sourceText.slice(0, 2)) {
    const mod = pool(data, magic).find(entry => entry.text === text);

    assert.ok(mod, text);
    magic.mods.push(make(mod, () => .5));
  }

  // The crafted 47–53% is real Essence output even though the natural tier requires ilvl 41.
  const essence = apply(data, magic, 'Greater Essence of Seeking', [], () => .5);

  assert.ok(essence.ok, essence.message);
  assert.equal(essence.item.rarity, 'rare');
  assert.ok(essence.item.mods.some(mod => mod.group === targets[3][0] && mod.crafted));

  for (const text of sourceText.slice(2)) {
    const mod = pool(data, essence.item).find(entry => entry.text === text);

    assert.ok(mod, text);
    essence.item.mods.push(make(mod, () => .5));
  }

  return essence.item;
}

function targetIndex(item: Item, group: string) {
  const index = item.mods.findIndex(mod => mod.group === group);

  assert.ok(index >= 0, group);

  return index;
}

function markAll(source: Item) {
  let item = source;

  for (const [group] of targets) {
    const index = targetIndex(item, group);
    const original = item.mods[index]!;
    const mark = apply(data, item, thread, [], () => .5, index);

    assert.ok(mark.ok, group + ': ' + mark.message);
    const pending = mark.item.mods[index]!;

    assert.equal(pending.group, original.group, 'pending forge must reserve modifier group');
    assert.equal(pending.text, original.text, 'no instant upgrade before bench');
    assert.deepEqual(pending.rolls, original.rolls, 'no reroll before bench');
    assert.ok(!pending.fractured, 'must allow all marks before first fracture');
    assert.ok(!pool(data, mark.item).some(entry => entry.group === group), 'pending group cannot roll a duplicate');
    const repeated = apply(data, mark.item, thread, [], () => 0, index);

    assert.equal(repeated.ok, false, 'same pending property cannot be marked twice');
    assert.deepEqual(repeated.item, mark.item);
    item = mark.item;
  }

  return item;
}

function checkBench(marked: Item, random: Random, end: 'min' | 'max') {
  const result = apply(data, marked, bench, [], random);

  assert.ok(result.ok, result.message);
  assert.equal(result.item.level, marked.level);
  assert.equal(result.item.rarity, 'rare');
  assert.equal(result.item.mods.length, 5);
  assert.equal(result.item.mods.filter(mod => mod.fractured).length, 4);
  assert.equal(result.item.mods.find(mod => mod.text === sourceText[0])?.fractured, undefined);

  for (const [group, text, min, max, level] of targets) {
    const upgraded = result.item.mods.find(mod => mod.group === group);

    assert.ok(upgraded, group);
    assert.equal(upgraded.text, text);
    assert.equal(upgraded.level, level, 'exact next natural tier, can exceed item level');
    assert.deepEqual(upgraded.rolls, [end === 'min' ? min : max]);
    assert.equal(upgraded.fractured, true);
  }

  assert.equal(apply(data, result.item, bench, [], random).ok, false);
  assert.equal(apply(data, result.item, thread, [], random, 0).ok, false);

  return result.item;
}

for (const level of [33, 35]) {
  void test('Voodoo Focus ilvl ' + level + ' queues all four specific Sanguar upgrades and one bench fractures them', () => {
    const original = prepare(level);
    const snapshot = structuredClone(original);
    const onlyTier = apply(data, original, thread, [], () => .5, targetIndex(original, 'IncreaseSocketedGemLevel'));

    assert.equal(onlyTier.ok, false, 'the +1 has no higher natural tier');
    assert.deepEqual(onlyTier.item, original);
    const marked = markAll(original);

    assert.deepEqual(original, snapshot);
    assert.ok(marked.mods.every(mod => !mod.fractured));
    checkBench(marked, () => 0, 'min');
    checkBench(marked, () => .999999, 'max');
  });
}

void test('forge limits preserve legal class, rarity, ilvl and already-fractured restrictions', () => {
  const tooHigh = prepare(36);
  const magic = { ...newItem(base, 35), rarity: 'magic' as const, mods: [prepare(35).mods[0]!] };
  const fractured = prepare(35);

  fractured.mods[0] = { ...fractured.mods[0]!, fractured: true };

  for (const item of [tooHigh, magic, fractured]) {
    const before = structuredClone(item);
    const attempt = apply(data, item, thread, [], () => .5, targetIndex(item, item.mods[0]!.group));

    assert.equal(attempt.ok, false);
    assert.deepEqual(attempt.item, before);
    assert.deepEqual(attempt.used, []);
  }

  const wrong = data.bases.find(entry => entry.name === 'Ruby Ring')!;
  const wrongClass = { ...newItem(wrong, 35), rarity: 'rare' as const, mods: [prepare(35).mods[0]!] };
  const refusal = apply(data, wrongClass, thread, [], () => .5, 0);

  assert.equal(refusal.ok, false);
  assert.deepEqual(refusal.item, wrongClass);
});

void test('one ordinary fracture cannot be bypassed by placing another forge mark', () => {
  const source = prepare();
  const fractured = apply(data, source, 'Fracturing Orb', [], () => 0);

  assert.ok(fractured.ok, fractured.message);
  const index = targetIndex(fractured.item, 'DefencesPercent');
  const refusal = apply(data, fractured.item, thread, [], () => 0, index);

  assert.equal(refusal.ok, false);
  assert.deepEqual(refusal.item, fractured.item);
});


void test('guided preset has exactly four targeted marks, one bench and no false brick between steps', () => {
  const preset = (presets as unknown as (Preset & Plan)[]).find(entry => entry.id === 'voodoo-focus-ilvl35-forgemarks');

  assert.ok(preset, 'ilvl 35 recipe must be discoverable');
  assert.equal(preset.level, 35);
  assert.equal(preset.base, 'Voodoo Focus');
  assert.deepEqual(preset.steps.slice(0, 8).map(step => step.use), ['Greater Essence of Seeking', 'Exalted Orb', 'Exalted Orb', thread, thread, thread, thread, bench]);
  assert.equal(preset.steps.filter(step => step.use === thread).length, 4);
  assert.equal(preset.steps.filter(step => step.use === bench).length, 1);
  let item = presetItem(data, base, preset);

  assert.equal(item.rarity, 'magic');
  assert.equal(brick(data, item, preset, 0, () => .5), undefined);
  const essence = apply(data, item, preset.steps[0]!.use, [], () => .5);

  assert.ok(essence.ok);
  item = essence.item;
  assert.equal(brick(data, item, preset, 1, () => .5), undefined);

  for (const [index, text] of sourceText.slice(2).entries()) {
    const step = preset.steps[1 + index]!;
    let found: Item | undefined;

    for (let n = 0; n < 1500; n++) {
      const result = apply(data, item, step.use, step.omens ?? [], () => (n + .5) / 1500);

      if (result.ok && result.item.mods.some(mod => mod.text === text)) {
        found = result.item;
        break;
      }
    }

    assert.ok(found, text);
    item = found;
    assert.equal(brick(data, item, preset, 2 + index, () => .5), undefined);
  }

  const order = ['DefencesPercent', 'WeaponCasterDamagePrefix', 'SpellCriticalStrikeChanceIncrease', 'CriticalStrikeMultiplier'];

  for (const [index, group] of order.entries()) {
    const result = apply(data, item, thread, [], () => .5, targetIndex(item, group));

    assert.ok(result.ok);
    item = result.item;
    assert.equal(brick(data, item, preset, 4 + index, () => .5), undefined);
  }

  const forged = checkBench(item, () => 0, 'min');

  assert.equal(brick(data, forged, preset, 8, () => .5), undefined);
});
