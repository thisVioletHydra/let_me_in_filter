import type { CraftData } from '../sim/data.ts';
import type { Item } from '../sim/item.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };

const sim = data as unknown as CraftData;
const base = sim.bases.find(entry => entry.name === 'Voodoo Focus')!;
const seed: Item['mods'][number] = { affix: 'p', group: 'fixture', text: 'Fixture property', rolls: [], level: 1, tags: [] };

const gated = [
  ['Orb of Transmutation', 'normal', 44, 70],
  ['Orb of Augmentation', 'magic', 44, 70],
  ['Regal Orb', 'magic', 35, 50],
  ['Exalted Orb', 'rare', 35, 50],
  ['Chaos Orb', 'rare', 35, 50],
] as const;

for (const [orb, rarity, greater, perfect] of gated)
  for (const [tier, floor] of [['Greater', greater], ['Perfect', perfect]] as const) {
    void nodeTest(`${tier} ${orb} rejects below modifier floor without altering item or consuming omens`, () => {
      const source: Item = { ...newItem(base, floor - 1), rarity, mods: rarity === 'normal' ? [] : [seed] };
      const original = structuredClone(source);
      const omens = ['Omen of Sinistral Erasure', 'Omen of Greater Exaltation'];
      const refused = apply(sim, source, `${tier} ${orb}`, omens, () => 0);

      assert.equal(refused.ok, false, refused.message);
      assert.deepEqual(refused.item, original);
      assert.deepEqual(source, original);
      assert.deepEqual(refused.used, []);
    });
  }

for (const [currency, rarity] of [['Regal Orb', 'magic'], ['Chaos Orb', 'rare']] as const) {
  void nodeTest(`${currency} with no eligible new modifier is atomic even after a valid first step`, () => {
    const source: Item = { ...newItem(base, 82), rarity, mods: [seed] };
    const original = structuredClone(source);
    const emptyPool = { ...sim, mods: [] };
    const result = apply(emptyPool, source, currency, ['Omen of Sinistral Erasure'], () => 0);

    assert.equal(result.ok, false, result.message);
    assert.deepEqual(result.item, original);
    assert.deepEqual(source, original);
    assert.deepEqual(result.used, []);
  });
}

void nodeTest('Orb of Chance may not create an anonymous unique on a base with no supported unique model', () => {
  const source = newItem(base, 82);
  const original = structuredClone(source);
  const result = apply(sim, source, 'Orb of Chance', [], () => 0);

  assert.equal(result.ok, false, result.message);
  assert.deepEqual(result.item, original);
  assert.deepEqual(source, original);
  assert.deepEqual(result.used, []);
});

for (const [orb, rarity] of [['Greater Regal Orb', 'magic'], ['Perfect Regal Orb', 'magic'], ['Greater Chaos Orb', 'rare'], ['Perfect Chaos Orb', 'rare']] as const) {
  void nodeTest(`${orb} with a valid pool actually writes a new modifier`, () => {
    const source: Item = { ...newItem(base, 82), rarity, mods: [seed] };
    const original = structuredClone(source);
    const result = apply(sim, source, orb, [], () => 0);

    assert.equal(result.ok, true, result.message);
    assert.equal(result.item.rarity, 'rare');
    assert.equal(result.item.mods.length, orb.includes('Regal') ? 2 : 1);
    assert.ok(result.item.mods.some(mod => mod.group !== seed.group && mod.level >= (orb.startsWith('Greater') ? 35 : 50)));
    assert.deepEqual(source, original);
  });
}
