import type { CraftData } from '../sim/data.ts';
import type { Item, Mod } from '../sim/item.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';
import { parseItem } from '../sim/paste.ts';
import { choose, possible, reveal } from '../sim/reveal.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };

const sim = data as unknown as CraftData;
const fixture = (count: number): Item => {
  const base = sim.bases.find(entry => entry.name === 'Iron Ring')!;
  const mods: Mod[] = Array.from({ length: count }, (_, index) => ({ affix: index < 3 ? 'p' : 's', group: 'keeper' + index, text: 'Keeper ' + index, level: 1, tags: [], rolls: [], origin: [] }));

  return { ...newItem(base, 75), rarity: 'rare', mods };
};

test('Essence of the Abyss is the only modifier removed, at any roll and even with open affixes', () => {
  for (const count of [5, 6]) {
    const result = apply(sim, fixture(count), 'Essence of the Abyss', [], () => 0.99);
    assert.equal(result.ok, true, result.message);

    const original = result.item;
    const keepers = original.mods.filter(mod => mod.group !== 'Essence of the Abyss');
    const before = structuredClone(original);

    for (const value of [0, 0.5, 0.99]) {
      const replaced = apply(sim, original, 'Preserved Collarbone', [], () => value);
      assert.equal(replaced.ok, true, replaced.message);
      assert.equal(replaced.item.mods.length, original.mods.length);
      assert.deepEqual(replaced.item.mods.filter(mod => !mod.hidden), keepers);
      const possibilities = possible(sim, replaced.item);

      assert.ok(possibilities.length);
      assert.ok(possibilities.every(entry => entry.share === undefined));
      const shown = reveal(sim, replaced.item, [], () => value);

      assert.ok(shown.ok, shown.message);
      assert.ok(shown.item.mods.find(mod => mod.hidden)?.options?.length);
      const chosen = choose(shown.item, 0);

      assert.equal(chosen.mods.length, original.mods.length);
      assert.deepEqual(chosen.mods.filter(mod => !mod.desecrated), keepers);
      assert.equal(chosen.mods.filter(mod => mod.desecrated && !mod.hidden).length, 1);
      assert.deepEqual(original, before);
    }
  }
});

test('the regular bone restrictions remain gates for Mark of the Abyssal Lord', () => {
  const made = apply(sim, fixture(6), 'Essence of the Abyss', [], () => 0).item;
  assert.equal(apply(sim, made, 'Preserved Rib').ok, false);
  assert.equal(apply(sim, { ...made, rarity: 'magic' }, 'Preserved Collarbone').ok, false);
  assert.equal(apply(sim, made, 'Gnawed Collarbone').ok, false);
  assert.equal(apply(sim, { ...made, level: 39 }, 'Ancient Collarbone').ok, false);
  assert.equal(apply(sim, made, 'Preserved Collarbone', ['Omen of Dextral Necromancy']).ok, false);
  assert.equal(apply(sim, made, 'Preserved Collarbone', ['Omen of Putrefaction']).ok, false);

  const existing = structuredClone(made);
  existing.mods[0]!.desecrated = true;
  assert.equal(apply(sim, existing, 'Preserved Collarbone').ok, false);
});

test('pasting an existing Mark with an unknown side fails instead of dropping the modifier', () => {
  for (const line of ['Bears the Mark of the Abyssal Lord', 'Bears the Mark of the Abyssal Lord (crafted)', 'Mark of the Abyssal Lord']) {
    const pasted = parseItem(sim, ['Item Class: Rings', 'Rarity: Rare', 'Test Ring', 'Iron Ring', '--------', 'Item Level: 75', '--------', line].join('\n'));
    assert.equal(typeof pasted, 'string');
    assert.match(String(pasted), /Mark of the Abyssal Lord/u);
  }
});
