import { apply, craftData, newItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const base = craftData.bases.find(entry => entry.name === 'Voodoo Focus')!;
const original = { ...newItem(base, 33), rarity: 'rare' as const, mods: [{ affix: 's' as const, group: 'example', level: 1, tags: [], rolls: [1], text: '+1' }] };
const noDice = () => { throw new Error('Refused action must not draw RNG'); };

test('all ten tiered orbs refuse below their exact ilvl threshold before rolling or spending', () => {
  for (const [orb, threshold, rarity] of [
    ['Orb of Transmutation', [44, 70], 'normal'],
    ['Orb of Augmentation', [44, 70], 'magic'],
    ['Regal Orb', [35, 50], 'magic'],
    ['Chaos Orb', [35, 50], 'rare'],
    ['Exalted Orb', [35, 50], 'rare'],
  ] as const) {
    for (const [index, label] of ['Greater', 'Perfect'].entries()) {
      const item = { ...original, rarity, level: threshold[index]! - 1 };
      const result = apply(craftData, item, label + ' ' + orb, ['Omen of Whittling'], noDice);
      assert.equal(result.ok, false);
      assert.equal(result.item, item);
      assert.deepEqual(result.used, []);
      assert.match(result.message, new RegExp(String(threshold[index]!)));
    }
  }
});

test('no replacement candidates must not turn Chaos into Annulment or Regal into a rarity-only upgrade', () => {
  const empty = { ...craftData, mods: [] };

  for (const [name, rarity] of [['Greater Chaos Orb', 'rare'], ['Greater Regal Orb', 'magic']] as const) {
    const item = { ...original, rarity, level: 35 };
    const result = apply(empty, item, name, ['Omen of Whittling'], () => 0.5);
    assert.equal(result.ok, false);
    assert.equal(result.item, item);
    assert.deepEqual(result.used, []);
    assert.equal(item.mods.length, 1);
  }
});

test('unsupported Chance cannot spend or destroy a normal item even through direct calls', () => {
  const item = newItem(base, 80);
  const result = apply(craftData, item, 'Orb of Chance', ['Omen of Chance'], noDice);
  assert.equal(result.ok, false);
  assert.equal(result.item, item);
  assert.deepEqual(result.used, []);
  assert.match(result.message, /не моделируется/u);
});


test('an Altered Collarbone is not accepted as an ordinary Preserved Collarbone', () => {
  const item = { ...original, base: craftData.bases.find(entry => entry.cls === 'Ring')! };
  const result = apply(craftData, item, 'Altered Collarbone', [], noDice);
  assert.equal(result.ok, false);
  assert.equal(result.item, item);
  assert.match(result.message, /Altered/u);
});


test('Alchemy cannot convert an item unless it can supply all four promised modifiers', () => {
  const item = { ...original, rarity: 'magic' as const };
  const data = { ...craftData, mods: [] };
  const result = apply(data, item, 'Orb of Alchemy', [], noDice);
  assert.equal(result.ok, false);
  assert.equal(result.item, item);
  assert.equal(item.rarity, 'magic');
  assert.equal(item.mods.length, 1);
  assert.deepEqual(result.used, []);
});
