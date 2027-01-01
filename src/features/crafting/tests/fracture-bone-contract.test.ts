import { apply, choose, craftData, presetItem, reveal } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../data/craft-rule-audit.json' with { type: 'json' };

// GGG patch 1.0: four fracturable, not four arbitrary modifiers.
// https://pathofexile2.com/community/post/683/comment/1831
// Current tooltip corroborates the rule, including unrevealed Desecrated eligibility.
// https://poe2db.tw/us/Fractured_Modifiers
// https://poe2db.tw/us/Desecrated_Modifiers
const base = craftData.bases.find(entry => entry.name === 'Voodoo Focus')!;
const target = '+1 to Level of all Spell Skills';

function ordinary(count: number) {
  const random = () => .3;
  const magic = presetItem(craftData, base, { level: 81, magicMod: target });
  const augmented = apply(craftData, magic, 'Greater Orb of Augmentation', [], random);
  assert.ok(augmented.ok);
  const rare = apply(craftData, augmented.item, 'Regal Orb', [], random);
  assert.ok(rare.ok);
  let item = rare.item;

  while (item.mods.length < count) {
    const next = apply(craftData, item, 'Exalted Orb', [], random);
    assert.ok(next.ok);
    item = next.item;
  }

  assert.equal(item.mods.length, count);
  assert.ok(item.mods.some(mod => mod.text === target));
  assert.ok(item.mods.every(mod => !mod.desecrated && !mod.fractured));

  return item;
}

function bone(count: number, opened: boolean) {
  const initial = ordinary(count);
  const omens = initial.mods.filter(mod => mod.affix === 'p').length < 3 ? ['Omen of Sinistral Necromancy'] : ['Omen of Dextral Necromancy'];
  const result = apply(craftData, initial, 'Preserved Rib', omens, () => .4);
  assert.ok(result.ok, result.message);
  const hidden = result.item.mods.find(mod => mod.desecrated);
  assert.ok(hidden?.hidden);
  assert.equal(result.item.mods.length, count + 1);
  if (opened === null || opened === undefined)
    return result.item;

  const revealed = reveal(craftData, result.item, [], () => .4);
  assert.ok(revealed.ok);
  const chosen = choose(revealed.item, 0);
  assert.ok(chosen.mods.some(mod => mod.desecrated && !mod.hidden));

  return chosen;
}

for (const opened of [false, true]) {
  void test('three ordinary + one ' + (opened ? 'revealed' : 'hidden') + ' Desecrated cannot activate Fracturing Orb', () => {
    const item = bone(3, opened);
    const before = structuredClone(item);
    const result = apply(craftData, item, 'Fracturing Orb', [], () => 0);
    assert.equal(result.ok, false, 'Old 0.4 cheap bone trick must be refused');
    assert.deepEqual(result.item, before);
    assert.deepEqual(item, before);
    assert.deepEqual(result.used, []);
  });

  void test('four ordinary + one ' + (opened ? 'revealed' : 'hidden') + ' Desecrated can fracture only an ordinary line', () => {
    const item = bone(4, opened);
    const before = structuredClone(item);
    const possible: string[] = [];

    for (let index = 0; index < 4; index++) {
      const result = apply(craftData, item, 'Fracturing Orb', [], () => (index + .5) / 4);
      assert.ok(result.ok, result.message);
      assert.equal(result.item.mods.length, 5);
      const fractured = result.item.mods.filter(mod => mod.fractured);
      assert.equal(fractured.length, 1);
      assert.ok(!fractured[0]!.desecrated && !fractured[0]!.hidden);
      assert.deepEqual(result.item.mods.find(mod => mod.desecrated), before.mods.find(mod => mod.desecrated));
      possible.push(fractured[0]!.text);
    }

    assert.equal(new Set(possible).size, 4);
    assert.ok(possible.includes(target), '+1 remains a valid fracture target among the four ordinary modifiers');
    assert.deepEqual(item, before);
  });
}

void test('the published current rule clearly rejects three ordinary plus one hidden Desecrated', () => {
  const row = ledger.rules.find(entry => entry.id === 'fracturing-desecrated');
  assert.ok(row);
  const ru = row.correctedText ?? row.note;
  const en = row.correctedTextEn ?? row.noteEn ?? '';
  assert.match(ru, /три обычн|3 обычн/iu);
  assert.match(ru, /нераскрыт|скрыт/iu);
  assert.match(ru, /четыре обычн|4 обычн|четыре раскалываем|4 раскалываем/iu);
  assert.match(en, /three ordinary|3 ordinary/iu);
  assert.match(en, /unrevealed|hidden/iu);
  assert.match(en, /four (?:ordinary|fracturable)|4 (?:ordinary|fracturable)/iu);
  assert.ok(row.evidence.some(entry => /pathofexile2\.com|poe2db\.tw\/us\/Version_1\.0\.0/u.test(entry.url)));
});
