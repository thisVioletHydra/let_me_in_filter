import type { CraftData } from '../sim/data.ts';

import { apply } from '../sim/engine.ts';
import { newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };

const sim = data as unknown as CraftData;
const base = sim.bases.find(entry => entry.name === 'Lazuli Ring')!;

function resistance(element: string, value: number) {
  const mod = sim.mods.find(entry => entry.text === `+(36-40)% to ${element} Resistance`
    && entry.spawn.some(([tag, weight]) => weight > 0 && base.tags.includes(tag)));
  assert.ok(mod);

  return { ...mod, rolls: [value, value] };
}

function ring(...mods: ReturnType<typeof resistance>[]) {
  return { ...newItem(base, 82), rarity: 'rare' as const, mods };
}

for (const [name, element, low, high] of [
  ['Chilling Flux', 'Cold', 36, 40],
  ['Void Flux', 'Chaos', 20, 23],
] as const) {
  for (const [rng, expected] of [[0, low], [0.5, low + 2], [0.999, high]] as const) {
    void nodeTest(`${name}: fresh target roll ${expected} independent of old roll`, () => {
      for (const old of [36, 40]) {
        const source = ring(resistance('Fire', old));
        const result = apply(sim, source, name, [], () => rng);
        assert.ok(result.ok, result.message);
        assert.equal(result.item.mods[0]?.text, `+(${low}-${high})% to ${element} Resistance`);
        assert.equal(result.item.mods[0]?.rolls[0], expected);
        assert.equal(source.mods[0]?.rolls[0], old);
      }
    });
  }
}

void nodeTest('Flux refuses duplicate target or only fractured source without spending', () => {
  const fire = resistance('Fire', 40);
  const fractured = { ...fire, fractured: true };

  for (const source of [ring(fire, resistance('Cold', 36)), ring(fractured)]) {
    const result = apply(sim, source, 'Chilling Flux', [], () => 0);
    assert.equal(result.ok, false);
    assert.equal(result.item, source);
    assert.deepEqual(result.used, []);
  }
});
