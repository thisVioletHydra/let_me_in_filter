import { apply, blockedCurrency, craftData, fractureBlockedReason, newItem, shelf } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

// The current Orb tooltip says "Cannot be used on Fractured items".
// https://poe2db.tw/us/Fracturing_Orb
// Essence of the Breach gives a Fractured Crafted modifier, not a permission for another Orb.
// https://poe2db.tw/us/Essence_of_the_Breach
const data = craftData;
const base = data.bases.find(entry => entry.name === 'Amethyst Ring')!;
const random = () => .38;

function rare() {
  const result = apply(data, newItem(base, 82), 'Orb of Alchemy', [], random);
  assert.ok(result.ok, result.message);
  assert.equal(result.item.mods.length, 4);

  return result.item;
}

const orb = 'Fracturing Orb';
const breach = 'Essence of the Breach';
const orbShelf = (item: ReturnType<typeof rare>) => shelf(data, item.base.cls, item).find(group => group.name === 'Сферы')!;

for (const source of [orb, breach]) {
  void test('Fracturing Orb is visible but blocked after ' + source, () => {
    const initial = rare();
    const first = apply(data, initial, source, [], random);
    assert.ok(first.ok, first.message);
    assert.equal(first.item.mods.filter(mod => mod.fractured).length, 1);
    assert.equal(first.item.mods.some(mod => mod.fractured && mod.crafted), source === breach);
    assert.deepEqual(blockedCurrency(first.item, orb), fractureBlockedReason);
    assert.equal(orbShelf(first.item).list.includes(orb), true);
    assert.deepEqual(orbShelf(first.item).blocked?.[orb], fractureBlockedReason);
    assert.equal(orbShelf(first.item).blocked?.['Divine Orb'], undefined);
    assert.equal(blockedCurrency(first.item, 'Divine Orb'), undefined);

    const failure = apply(data, first.item, orb, [], random);
    assert.equal(failure.ok, false);
    assert.equal(failure.message, fractureBlockedReason.ru);
    assert.deepEqual(failure.item, first.item);
    assert.deepEqual(failure.used, []);
    assert.equal(orbShelf(initial).blocked?.[orb], undefined);
  });
}

void test('the legal ordering Orb first, then Essence of the Breach remains available', () => {
  const ordinary = apply(data, rare(), orb, [], random);
  assert.ok(ordinary.ok);
  assert.equal(blockedCurrency(ordinary.item, breach), undefined);
  const crafted = apply(data, ordinary.item, breach, [], random);
  assert.ok(crafted.ok, crafted.message);
  assert.equal(crafted.item.mods.filter(mod => mod.fractured).length, 2);
});
