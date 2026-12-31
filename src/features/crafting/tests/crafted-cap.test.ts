import type { CraftData } from '../sim/data.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;
const base = data.bases.find(entry => entry.name === 'Felled Greatclub')!;
const random = () => 0;
const ast = "Astrid's Creativity";

function craftingStart() {
  const magic = apply(data, newItem(base, 82, random), 'Orb of Transmutation', [], random);
  assert.ok(magic.ok);
  const essence = apply(data, magic.item, 'Essence of Haste', [], random);
  assert.ok(essence.ok);
  assert.equal(essence.item.mods.filter(mod => mod.crafted).length, 1);

  return essence.item;
}

// Current game data: https://poe2db.tw/us/Rune
// Astrid's Creativity is Limited to: 1, Socket-bound, with one additional Crafted Modifier.
void nodeTest('Astrid permits a second crafted affix, blocks a third, and cannot be duplicated', () => {
  let item = craftingStart();
  const secondRefused = apply(data, item, 'Perfect Essence of Battle', [], random);
  assert.equal(secondRefused.ok, false);
  assert.deepEqual(secondRefused.item, item);

  for (let n = 0; n < 2; n++) {
    const socket = apply(data, item, "Artificer's Orb", [], random);
    assert.ok(socket.ok);
    item = socket.item;
  }

  const installed = apply(data, item, ast, [], random, 0);
  assert.ok(installed.ok);
  item = installed.item;
  const duplicate = apply(data, item, ast, [], random, 1);
  assert.equal(duplicate.ok, false);
  assert.deepEqual(duplicate.item, item);

  const second = apply(data, item, 'Perfect Essence of Battle', [], random);
  assert.ok(second.ok);
  item = second.item;
  assert.equal(item.mods.filter(mod => mod.crafted).length, 2);
  assert.ok(item.mods.some(mod => mod.crafted && mod.group === 'IncreasedAttackSpeed'));
  assert.ok(item.mods.some(mod => mod.crafted && mod.group === 'IncreaseSocketedGemLevel'));

  const third = apply(data, item, 'Perfect Essence of Haste', [], random);
  assert.equal(third.ok, false);
  assert.deepEqual(third.item, item);
  assert.equal(apply(data, item, 'Iron Rune', [], random, 0).ok, false);
});

void nodeTest('removing the only crafted modifier frees the ordinary crafted slot', () => {
  const item = craftingStart();
  // A successful Annulment removing the crafted (last) modifier.
  const annulled = apply(data, item, 'Orb of Annulment', [], () => 0.99);
  assert.ok(annulled.ok);
  assert.equal(annulled.item.mods.filter(mod => mod.crafted).length, 0);
  const replacement = apply(data, annulled.item, 'Perfect Essence of Battle', [], random);
  assert.ok(replacement.ok);
  assert.equal(replacement.item.mods.filter(mod => mod.crafted).length, 1);
});
