import type { Item, Mod } from '../sim/item.ts';

import { apply, craftData, modText, newItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const base = craftData.bases.find(entry => entry.name === 'Ruby Ring')!;
const prefix: Mod = { affix: 'p', group: 'life', text: '+(70-80) to maximum Life', rolls: [73], level: 40, tags: [] };
const suffix: Mod = { affix: 's', group: 'res', text: '+(20-30)% to Fire Resistance', rolls: [26], level: 40, tags: [] };
const rare = (): Item => ({ ...newItem(base, 82, () => 0), rarity: 'rare', mods: [structuredClone(prefix), structuredClone(suffix)] });

for (const [name, omens, random, index] of [
  ['ordinary first', [], 0, 0],
  ['ordinary last', [], .99, 1],
  ['sinistral', ['Omen of Sinistral Annulment'], .99, 0],
  ['dextral', ['Omen of Dextral Annulment'], 0, 1],
] as const) {
  void test(`Annulment identifies the actual removed roll: ${name}`, () => {
    const before = rare();
    const snapshot = structuredClone(before);
    const result = apply(craftData, before, 'Orb of Annulment', [...omens], () => random);
    assert.equal(result.ok, true);
    assert.deepEqual(result.used, omens);
    assert.equal(result.item.mods.length, 1);
    assert.equal(result.item.mods[0]!.group, before.mods[1 - index]!.group);
    assert.ok(result.message.includes(modText(before, before.mods[index]!)), result.message);
    assert.ok(!result.message.includes(modText(before, before.mods[1 - index]!)), result.message);
    assert.deepEqual(before, snapshot);
  });
}

void test('an impossible annul does not report or consume a removal', () => {
  for (const item of [
    { ...rare(), mods: [{ ...prefix, fractured: true }, { ...suffix, fractured: true }] },
    { ...rare(), corrupted: true },
    { ...rare(), mirrored: true },
    { ...rare(), mods: [suffix] },
  ]) {
    const result = apply(craftData, item, 'Orb of Annulment', ['Omen of Sinistral Annulment'], () => 0);
    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.equal(result.item, item);
    assert.ok(!result.message.includes(modText(item, prefix)));
    assert.ok(!result.message.includes(modText(item, suffix)));
  }
});
