import { apply, craftData, craftPresets, pool, presetItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const target = '+1 to Level of all Spell Skills';
const focus = craftData.bases.find(base => base.name === 'Voodoo Focus')!;
const candidates = craftPresets.filter(entry => entry.base === focus.name && entry.magicMod === target);

void test('focus preset ready starter is a legal purchased/test magic +1, not an alleged guaranteed roll', () => {
  const selected = candidates.find(entry => entry.steps[0]?.use === 'Greater Essence of Seeking');
  assert.ok(selected, 'there must be a directly testable +1 focus + Seeking route');
  const item = presetItem(craftData, focus, selected);
  assert.equal(item.rarity, 'magic');
  const prefix = item.mods.find(mod => mod.text === target);
  assert.ok(prefix);
  assert.equal(prefix.affix, 'p');
  assert.equal(prefix.level, 33);
  assert.ok(item.mods.filter(mod => mod.affix === 'p').length <= 1);
  assert.ok(item.mods.filter(mod => mod.affix === 's').length <= 1);
  assert.ok(pool(craftData, { ...item, mods: [] }, 'p').some(mod => mod.text === target));
  assert.match(selected.note ?? '', /куплен|найден|покуп|стартов|готовая|тестов|bought|purchased|test base/iu);
  assert.ok(!selected.steps.some(step => /Greater|Perfect/u.test(step.use) && /Transmutation|Chaos|Exalted/u.test(step.use) && step.text.includes('гарантирует +1')));
  assert.equal(new Set(craftPresets.map(entry => entry.id)).size, craftPresets.length);
});

void test('Seeking adds a legal distinct crit suffix, never rerolls +1 or passes a failed cost', () => {
  for (const preset of candidates.filter(entry => entry.steps[0]?.use === 'Greater Essence of Seeking')) {
    const item = presetItem(craftData, focus, preset);
    const before = structuredClone(item);
    const expected = item.mods.find(mod => mod.text === target);
    const result = apply(craftData, item, 'Greater Essence of Seeking', [], () => .5);
    assert.ok(result.ok, result.message);
    assert.equal(result.item.rarity, 'rare');
    assert.deepEqual(result.item.mods.find(mod => mod.text === target)?.rolls, expected?.rolls);
    assert.equal(result.item.mods.find(mod => mod.text === target)?.group, expected?.group);
    assert.equal(result.item.mods.find(mod => mod.text === target)?.affix, 'p');
    const crit = result.item.mods.find(mod => mod.text.includes('increased Critical Hit Chance for Spells'));
    assert.ok(crit?.crafted && crit.affix === 's' && crit.rolls[0]! >= 47 && crit.rolls[0]! <= 53);
    assert.equal(new Set(result.item.mods.map(mod => mod.group)).size, result.item.mods.length);
    assert.deepEqual(item, before);
    assert.equal(apply(craftData, result.item, 'Greater Essence of Sorcery').ok, false);
  }
});


void test('high-end prepared magic Focus gives both crits after a single Seeking essence without pretending they were rolled', () => {
  const base = craftData.bases;
  const variants = craftPresets.filter(entry => base.some(candidate => candidate.name === entry.base && candidate.cls === 'Focus'));
  const selected = variants.map(preset => ({ preset, item: presetItem(craftData, base.find(candidate => candidate.name === preset.base)!, preset) })).find(({ preset, item }) => preset.steps[0]?.use === 'Greater Essence of Seeking' && item.rarity === 'magic' && item.mods.some(mod => mod.text === target) && item.mods.some(mod => mod.text.includes('increased Critical Spell Damage Bonus') && mod.level === 59 && mod.affix === 's'));
  assert.ok(selected, 'ready dual-crit test variant should start from an explicitly prepared blue +1/T1 crit damage base');
  assert.equal(selected.item.mods.length, 2);
  assert.ok(selected.item.mods.some(mod => mod.affix === 'p' && mod.text === target));
  assert.match(selected.preset.note ?? '', /куплен|найден|покуп|готов|тестов|bought|purchased|test base/iu);
  const result = apply(craftData, selected.item, 'Greater Essence of Seeking', [], () => .5);
  assert.ok(result.ok, result.message);
  assert.equal(result.item.rarity, 'rare');
  assert.equal(result.item.mods.length, 3);
  assert.ok(result.item.mods.some(mod => mod.text === target && mod.affix === 'p'));
  assert.ok(result.item.mods.some(mod => mod.text.includes('increased Critical Spell Damage Bonus') && mod.level === 59 && mod.affix === 's'));
  assert.ok(result.item.mods.some(mod => mod.text.includes('increased Critical Hit Chance for Spells') && mod.crafted && mod.affix === 's'));
  assert.equal(new Set(result.item.mods.map(mod => mod.group)).size, 3);
});
