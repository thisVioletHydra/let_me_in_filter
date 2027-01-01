import { apply, craftData, newItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

// Current Fracturing Orb cannot be used on a Fractured item, even when
// its fracture belongs to a Crafted modifier. Essence of the Breach
// remains usable *after* an ordinary fracture (if otherwise eligible).
// https://poe2db.tw/us/Fractured_Modifiers
// https://poe2crafting.com/guides/poe2-fracturing-orb
function ring() {
  const base = craftData.bases.find(entry => entry.name === 'Breach Ring')!;
  const initial = apply(craftData, newItem(base, 82), 'Orb of Alchemy', [], () => .3);
  assert.ok(initial.ok);
  const result = apply(craftData, initial.item, 'Exalted Orb', [], () => .3);
  assert.ok(result.ok);
  assert.ok(result.item.mods.length >= 5);

  return result.item;
}

void test('Essence of the Breach first creates a fractured-crafted mod that bars Fracturing Orb', () => {
  const item = ring();
  const essence = apply(craftData, item, 'Essence of the Breach', [], () => .3);
  assert.ok(essence.ok, essence.message);
  assert.ok(essence.item.mods.some(mod => mod.crafted && mod.fractured));
  assert.ok(essence.item.mods.filter(mod => !mod.fractured && !mod.desecrated).length >= 4);
  const before = structuredClone(essence.item);
  const fracture = apply(craftData, essence.item, 'Fracturing Orb', [], () => 0);
  assert.equal(fracture.ok, false);
  assert.deepEqual(fracture.item, before);
  assert.deepEqual(fracture.used, []);
});

void test('ordinary Fracturing Orb followed by Essence of the Breach keeps both protected lines', () => {
  const fracture = apply(craftData, ring(), 'Fracturing Orb', [], () => 0);
  assert.ok(fracture.ok, fracture.message);
  const protectedLine = fracture.item.mods.find(mod => mod.fractured)!;
  const essence = apply(craftData, fracture.item, 'Essence of the Breach', [], () => .3);
  assert.ok(essence.ok, essence.message);
  assert.equal(essence.item.mods.filter(mod => mod.fractured).length, 2);
  assert.ok(essence.item.mods.some(mod => mod.fractured && mod.crafted));
  assert.ok(essence.item.mods.some(mod => mod.fractured && mod.group === protectedLine.group));
});
