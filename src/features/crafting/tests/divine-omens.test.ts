import type { Base, CraftData } from '../sim/data.ts';
import type { Item, Mod } from '../sim/item.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';

const base: Base = { name: 'Test Ring', level: 1, cls: 'Ring', tags: [], implicits: ['+(10-20) to maximum Life'], implicitsRu: [] };
const data: CraftData = { bases: [base], checked: '2027-01-01', mods: [], essences: [], augments: [], grown: [], bloodmarks: [], vials: [] };
const explicit: Mod = { affix: 's', group: 'test', text: '(100-200)% increased test', rolls: [150], level: 1, tags: [], origin: ['Test'] };
const rare = (): Item => ({ ...newItem(base, 80, () => 0), rarity: 'rare', mods: [structuredClone(explicit)] });

void nodeTest('Blessed rerolls implicit ranges without touching explicit values or source', () => {
  const item = rare();
  const before = structuredClone(item);
  const result = apply(data, item, 'Divine Orb', ['Omen of the Blessed'], () => 0.99);
  assert.equal(result.ok, true);
  assert.deepEqual(result.used, ['Omen of the Blessed']);
  assert.deepEqual(result.item.implicitRolls, [[20]]);
  assert.deepEqual(result.item.mods, before.mods);
  assert.deepEqual(item, before);
});

void nodeTest('Blessed also works if the item has an implicit but no explicit rolls', () => {
  const item = newItem(base, 80, () => 0);
  const result = apply(data, item, 'Divine Orb', ['Omen of the Blessed'], () => 0.99);
  assert.equal(result.ok, true);
  assert.deepEqual(result.item.implicitRolls, [[20]]);
  assert.deepEqual(result.item.mods, []);
});

void nodeTest('Sanctification scales the existing rolls with the 1.0 lower endpoint instead of rerolling the range', () => {
  const item = rare();
  const result = apply(data, item, 'Divine Orb', ['Omen of Sanctification'], () => 0);
  assert.equal(result.ok, true);
  assert.deepEqual(result.used, ['Omen of Sanctification']);
  assert.deepEqual(result.item.mods[0]!.rolls, [117]);
  assert.deepEqual(result.item.implicitRolls, [[8]]);
  assert.equal(result.item.sanctified, true);
  assert.equal(item.sanctified, undefined);
  assert.deepEqual(item.mods[0]!.rolls, [150]);
  assert.equal(apply(data, result.item, 'Divine Orb').ok, false);
});

void nodeTest('Sanctification uses the upper endpoint of the 1.0 scale and preserves fractured lines', () => {
  const item = rare();
  item.mods.push({ ...explicit, group: 'fixed', fractured: true, rolls: [120] });
  const result = apply(data, item, 'Divine Orb', ['Omen of Sanctification'], () => 0.999999);
  assert.equal(result.ok, true);
  assert.deepEqual(result.item.mods.map(mod => mod.rolls), [[183], [120]]);
});

void nodeTest('unsupported combinations of Divine omens fail without consuming either', () => {
  const item = rare();
  const result = apply(data, item, 'Divine Orb', ['Omen of the Blessed', 'Omen of Sanctification'], () => 0);
  assert.equal(result.ok, false);
  assert.deepEqual(result.used, []);
  assert.equal(result.item, item);
});

void nodeTest('unmodelled Blessed targets with no variable implicit are refused without spending', () => {
  const item = rare();
  item.base = { ...base, implicits: ['+20 to maximum Life'] };
  const result = apply(data, item, 'Divine Orb', ['Omen of the Blessed'], () => 0);
  assert.equal(result.ok, false);
  assert.deepEqual(result.used, []);
  assert.equal(result.item, item);
});
