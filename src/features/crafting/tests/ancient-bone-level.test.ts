import type { CraftData } from '../sim/data.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };

const sim = data as unknown as CraftData;

nodeTest('Ancient bones refuse below their Minimum Modifier Level before changing the item', () => {
  for (const [bone, name] of [['Collarbone', 'Iron Ring'], ['Rib', 'Rusted Cuirass'], ['Jawbone', 'Withered Wand']] as const) {
    const base = sim.bases.find(entry => entry.name === name)!;
    const source = { ...newItem(base, 39), rarity: 'rare' as const };
    const before = structuredClone(source);
    const refused = apply(sim, source, `Ancient ${bone}`, ['Omen of Dextral Necromancy']);
    assert.equal(refused.ok, false, bone);
    assert.match(refused.message, /40/u);
    assert.deepEqual(refused.used, []);
    assert.deepEqual(refused.item, before);
    assert.deepEqual(source, before);

    const eligible = apply(sim, { ...source, level: 40 }, `Ancient ${bone}`, [], () => 0);
    assert.equal(eligible.ok, true, eligible.message);
    assert.equal(eligible.item.mods.find(mod => mod.hidden)?.level, 40);
    assert.equal(apply(sim, source, `Preserved ${bone}`, [], () => 0).ok, true);
    assert.equal(apply(sim, { ...source, level: 64 }, `Gnawed ${bone}`, [], () => 0).ok, true);
    assert.equal(apply(sim, { ...source, level: 65 }, `Gnawed ${bone}`, [], () => 0).ok, false);
  }
});
