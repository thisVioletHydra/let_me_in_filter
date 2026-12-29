import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../../data/craft-sim.json' with { type: 'json' };
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { apply } from '../../studio/crafting-sim/engine.ts';
import { choose, reveal } from '../../studio/crafting-sim/reveal.ts';
import { maxQuality, newItem } from '../../studio/crafting-sim/item.ts';
import presets from '../../data/craft-presets.json' with { type: 'json' };

type Preset = { title: string, base: string, level: number, steps: { use: string, omens?: string[], until?: string }[] };
const sim = data as unknown as CraftData;
const base = (name: string) => sim.bases.find(entry => entry.name === name)!;
function seeded(seed: number): () => number {
  let state = seed;

  return () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
}

void nodeTest('a Breach Ring takes catalysts up to 40% quality', () => {
  let item = newItem(base('Breach Ring'), 82);
  assert.equal(maxQuality(item), 40);
  for (let turn = 0; turn < 8; turn++)
    item = apply(sim, item, 'Flesh Catalyst').item;
  assert.equal(item.quality, 40);
  assert.equal(apply(sim, item, 'Flesh Catalyst').ok, false);
});

void nodeTest('every preset can be walked to the end', () => {
  for (const preset of presets as Preset[]) {
    for (let seed = 1; seed <= 200; seed++) {
      const random = seeded(seed * 7919);
      let item = newItem(base(preset.base), preset.level);
      for (const step of preset.steps) {
        for (let tries = 0; ; tries++) {
          if (step.use === 'reveal') {
            item = choose(reveal(sim, item, [], random).item, 0);
          } else {
            const result = apply(sim, item, step.use, step.omens ?? [], random);
            assert.ok(result.ok, `${preset.title}, ${step.use}: ${result.message}`);
            item = result.item;
          }
          if (step.until !== 'quality' || item.quality >= maxQuality(item))
            break;
          assert.ok(tries < 20);
        }
      }
      assert.ok(!item.mods.some(mod => mod.hidden));
      assert.ok(item.mods.filter(mod => mod.affix === 'p').length <= 3 && item.mods.filter(mod => mod.affix === 's').length <= 3);
    }
  }
});
