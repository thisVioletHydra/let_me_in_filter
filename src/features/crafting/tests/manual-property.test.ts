import { affixKey } from '../sim/affix-identity.ts';
import { addManualModifier, craftData as data, manualCandidates, newItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const base = data.bases.find(entry => entry.name === 'Sacred Focus')!;
const plusOne = data.mods.find(mod => mod.text === '+1 to Level of all Spell Skills' && mod.level === 33 && mod.spawn.some(([tag, weight]) => tag === 'focus' && weight > 0))!;
const selection = { key: affixKey(plusOne), rolls: [] };

void test('manual natural affix edits a new item immutably and spends no currency', () => {
  const original = newItem(base, 82);
  const before = structuredClone(original);
  const result = addManualModifier(data, original, selection);

  assert.ok(result.ok, result.message);
  assert.deepEqual(original, before);
  assert.notEqual(result.item, original);
  assert.equal(result.item.rarity, 'magic');
  assert.equal(result.item.mods.length, 1);
  assert.equal(result.item.mods[0]?.text, '+1 to Level of all Spell Skills');
  assert.deepEqual(result.used, []);
  assert.equal(addManualModifier(data, result.item, selection).ok, false);
});

void test('a fabricated key, invalid rolls and class/level mismatches cannot modify any item', () => {
  const original = newItem(base, 82);
  const ranged = manualCandidates(data, original).find(mod => mod.text === '(30-34)% increased Critical Spell Damage Bonus')!;

  assert.ok(ranged);
  const before = structuredClone(original);

  for (const candidate of [
    { key: 'not-an-affix', rolls: [] },
    { key: selection.key, rolls: [1] },
    { key: affixKey(ranged), rolls: [] },
    { key: affixKey(ranged), rolls: [29] },
    { key: affixKey(ranged), rolls: [35] },
    { key: affixKey(ranged), rolls: [30.5] },
    { key: affixKey(ranged), rolls: [Number.NaN] },
  ]) {
    const result = addManualModifier(data, original, candidate);

    assert.equal(result.ok, false);
    assert.deepEqual(result.item, before);
    assert.deepEqual(result.used, []);
  }

  const success = addManualModifier(data, original, { key: affixKey(ranged), rolls: [34] });

  assert.ok(success.ok);
  assert.deepEqual(success.item.mods[0]?.rolls, [34]);
  const wrong = data.bases.find(entry => entry.name === 'Rusted Cuirass')!;
  const low = data.bases.find(entry => entry.name === 'Twig Focus')!;

  for (const item of [newItem(wrong, 82), newItem(low, 10)]) {
    const result = addManualModifier(data, item, selection);

    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.deepEqual(result.item, item);
  }
});

void test('terminal items do not expose or directly accept manual natural modifiers', () => {
  const original = newItem(base, 82);
  const cases = [
    { ...original, corrupted: true },
    { ...original, mirrored: true },
    { ...original, sanctified: true },
    { ...original, destroyed: true },
    { ...original, rarity: 'unique' as const },
  ];

  for (const item of cases) {
    assert.deepEqual(manualCandidates(data, item), []);
    const result = addManualModifier(data, item, selection);

    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.deepEqual(result.item, item);
  }
});
