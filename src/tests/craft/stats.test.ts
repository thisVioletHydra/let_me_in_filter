import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import json from '../../data/craft-sim.json' with { type: 'json' };
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { apply } from '../../studio/crafting-sim/engine.ts';
import { newItem } from '../../studio/crafting-sim/item.ts';
import { itemStats } from '../../studio/crafting-sim/stats.ts';

const data = json as unknown as CraftData;
const item = (name: string, mods: string[]) => ({
  ...newItem(data.bases.find(base => base.name === name)!, 82), quality: 20,
  mods: mods.map(text => ({ affix: 'p' as const, group: text, text, rolls: [], level: 1, tags: [] })),
});

// The numbers PoE2DB shows in the header of these two uniques at 20% quality.
void nodeTest('quality multiplies the local damage of a weapon on its own', () => {
  const mace = itemStats(data, item('Wooden Club', ['Adds 10 to 16 Physical Damage', '20% reduced Attack Speed']));
  assert.ok(mace?.kind === 'weapon');
  assert.deepEqual(mace.damage, [{ type: 'Physical', min: 19, max: 31 }]);
  assert.equal(mace.aps, 1.16);
  const sword = itemStats(data, item('Cursed Blade', ['350% increased Physical Damage', '13% increased Attack Speed']));
  assert.ok(sword?.kind === 'weapon');
  assert.deepEqual(sword.damage, [{ type: 'Physical', min: 335, max: 562 }]);
  assert.equal(sword.aps, 1.41);
});

void nodeTest('quality and flat lines raise the defence of the base', () => {
  const chest = itemStats(data, item('Rusted Cuirass', ['+10 to Armour', '50% increased Armour']));
  assert.ok(chest?.kind === 'armour');
  assert.equal(chest.armour, Math.round(55 * 1.5 * 1.2));
});

void nodeTest('an augment goes into the chosen socket and a bound one stays', () => {
  const sword = { ...newItem(data.bases.find(base => base.name === 'Corroded Longsword')!, 82), sockets: [null, null] as (string | null)[] };
  const put = (item: typeof sword, name: string, socket?: number) => apply(data, item, name, [], Math.random, socket);
  const first = put(sword, 'Iron Rune').item;
  const full = put(first, 'Desert Rune').item;
  assert.deepEqual(full.sockets, ['Iron Rune', 'Desert Rune']);
  assert.equal(put(full, 'Glacial Rune').ok, false);
  assert.deepEqual(put(full, 'Glacial Rune', 1).item.sockets, ['Iron Rune', 'Glacial Rune']);
  assert.equal(put({ ...full, sockets: ['Passion of Aldur'] }, 'Iron Rune', 0).ok, false);
  assert.equal(put({ ...sword, corrupted: true }, 'Iron Rune').ok, true);
});
