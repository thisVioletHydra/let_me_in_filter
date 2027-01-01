import type { CraftData } from '../sim/data.ts';
import type { GoalStep, Plan as Recipe } from '../sim/goal.ts';

import { applyStep, brick } from '../sim/goal.ts';
import { apply } from '../sim/engine.ts';
import { presetItem } from '../sim/presets.ts';
import { choose, reveal } from '../sim/reveal.ts';
import { vialRefusal } from '../sim/blood.ts';
import { forgeRefusal } from '../sim/forge.ts';
import { maxQuality, newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };
import presets from '../data/craft-presets.json' with { type: 'json' };

type Preset = { title: string, base: string, level: number, magicMod?: string, magicSuffix?: string, steps: (GoalStep & { until?: string })[] };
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

void nodeTest('a magic starting modifier must be available on the base at its item level', () => {
  const focus = base('Voodoo Focus');
  const magicMod = '+1 to Level of all Spell Skills';
  const item = presetItem(sim, focus, { level: 65, magicMod });
  assert.equal(item.rarity, 'magic');
  assert.deepEqual(item.mods.map(mod => mod.text), [magicMod]);
  assert.throws(() => presetItem(sim, focus, { level: 32, magicMod }), /Invalid starting modifier/u);
});

void nodeTest('every preset can be walked to the end', () => {
  for (const preset of presets as Preset[]) {
    const targeted = preset.steps.some(step => step.target !== undefined);
    let completed = 0;

    for (let seed = 1; seed <= 200; seed++) {
      const random = seeded(seed * 7919);
      let item = presetItem(sim, base(preset.base), preset);

      let missed = false;

      for (const [index, step] of preset.steps.entries()) {
        // Targeted recipes can have explicitly documented stochastic checkpoints; misses are
        // not a broken currency flow. Every old preset still exercises every step in every seed.
        if (targeted && brick(sim, item, preset, index, random) !== undefined) {
          missed = true;
          break;
        }

        for (let tries = 0; ; tries++) {
          if (step.use === 'reveal') {
            item = choose(reveal(sim, item, [], random).item, 0);
          } else {
            const result = applyStep(sim, item, step, random);
            assert.ok(result.ok, `${preset.title}, ${step.use}: ${result.message}`);
            item = result.item;
          }

          if (step.until !== 'quality' || item.quality >= maxQuality(item))
            break;

          assert.ok(tries < 20);
        }
      }

      if (missed)
        continue;

      if (targeted)
        assert.equal(brick(sim, item, preset, preset.steps.length, random), undefined);

      completed++;
      assert.ok(!item.mods.some(mod => mod.hidden));
      assert.ok(item.mods.filter(mod => mod.affix === 'p').length <= 3 && item.mods.filter(mod => mod.affix === 's').length <= 3);
    }

    assert.ok(completed > 0, preset.title);
  }
});

// Every preset in the data must be winnable: an unreachable goal, checkpoint or step fails here with no code of its own.
void nodeTest('every preset goal can be reached', () => {
  for (const preset of presets as (Preset & Recipe)[]) {
    let wins = 0;

    for (let seed = 1; seed <= 20_000 && wins === 0; seed++) {
      const random = seeded(seed * 104_729);
      let item = presetItem(sim, base(preset.base), preset);
      let done = 0;
      while (done < preset.steps.length && brick(sim, item, preset, done, random) === undefined) {
        const step = preset.steps[done]! as GoalStep & { until?: string };
        if (step.use === 'reveal') {
          const shown = reveal(sim, item, [], random).item;
          const picks = [0, 1, 2].map(index => choose(shown, index)).filter(next => !next.mods.some(mod => mod.hidden));
          item = picks.find(next => brick(sim, next, preset, done + 1, random) === undefined) ?? picks[0]!;
        } else {
          do item = applyStep(sim, item, step, random).item;
          while (step.until === 'quality' && item.quality < maxQuality(item));
        }

        done++;
      }

      if (done === preset.steps.length && brick(sim, item, preset, done, random) === undefined)
        wins++;
    }

    assert.ok(wins > 0, preset.title);
  }
});

const recipe = (id: string) => (presets as (Preset & Recipe & { id: string })[]).find(entry => entry.id === id)!;
const line = (text: RegExp, level: number, value: number) => {
  const mod = sim.mods.find(entry => text.test(entry.text) && entry.level === level)!;

  return { ...mod, rolls: [value, value] };
};

void nodeTest('spirit without skill levels does not pass the amulet checkpoint', () => {
  const item = { ...newItem(base('Gold Amulet'), 75), rarity: 'rare' as const, mods: [line(/to Spirit$/u, 46, 48)] };
  assert.match(brick(sim, item, recipe('amulet-skills'), 4) ?? '', /уровням умений/u);
});

// No checkpoint says this: the rules do, because only prefixes are added after the second step.
void nodeTest('a crossbow without attack speed is lost by the rules alone', () => {
  const item = { ...newItem(base('Elegant Crossbow'), 81), rarity: 'magic' as const, mods: [line(/increased Physical Damage$/u, 1, 45)] };
  assert.match(brick(sim, item, recipe('crossbow-cheap'), 2) ?? '', /скорости атаки/u);
});

void nodeTest('a fractured item refuses every gold, oil and vial, and says why before a target is picked', () => {
  const ring = base('Lazuli Ring');
  const mod = { affix: 's' as const, group: 'x', text: '20% increased Cast Speed', level: 1, tags: [], rolls: [] };
  const item = { ...newItem(ring, 80), rarity: 'rare' as const, mods: [{ ...mod, affix: 'p' as const, fractured: true }, mod] };

  for (const name of ['Vermilion Gold', 'Auric Gold', 'Eternal Gold', 'Sanguar Oil'])
    assert.match(forgeRefusal(item, name)!, /расколот|уровня/u, name);

  assert.match(vialRefusal(item, 'Bloodvial of Rithva')!, /расколот/u);
  assert.equal(forgeRefusal({ ...item, mods: [mod] }, 'Eternal Gold'), undefined);
});

void nodeTest('gold marks over a revealed Desecrated line; oil and a hidden one stay refused', () => {
  const mod = { affix: 's' as const, group: 'x', text: '20% increased Cast Speed', level: 1, tags: [], rolls: [], desecrated: true };
  const item = { ...newItem(base('Lazuli Ring'), 30), rarity: 'rare' as const, mods: [mod] };
  const marked = apply(sim, item, 'Vermilion Gold', [], () => 0, 0);
  assert.equal(marked.ok, true);
  assert.equal(marked.item.mods[0]!.desecrated, undefined);
  assert.equal(marked.item.mods[0]!.affix, 's');
  assert.ok(marked.item.mods[0]!.forge);
  assert.equal(apply(sim, item, 'Sanguar Oil', [], () => 0, 0).ok, false);
  assert.equal(apply(sim, { ...item, mods: [{ ...mod, hidden: true }] }, 'Vermilion Gold', [], () => 0, 0).ok, false);
});

void nodeTest('greater and perfect forge materials have minimum item levels', () => {
  const mod = { affix: 's' as const, group: 'x', text: '20% increased Cast Speed', level: 1, tags: [], rolls: [] };
  const at = (level: number) => ({ ...newItem(base('Lazuli Ring'), level), rarity: 'rare' as const, mods: [mod] });

  for (const [name, minimum] of [['Auric Gold', 35], ['Eternal Gold', 50]] as const) {
    const below = at(minimum - 1);
    assert.match(forgeRefusal(below, name) ?? '', new RegExp(String(minimum), 'u'));
    assert.equal(apply(sim, below, name, [], () => 0, 0).ok, false);
    assert.equal(apply(sim, at(minimum), name, [], () => 0, 0).ok, true);
  }
});

void nodeTest('Void Flux transforms an elemental resistance to the equivalent chaos range', () => {
  const fire = line(/\+\(41-45\)% to Fire Resistance$/u, 82, 45);
  const item = { ...newItem(base('Lazuli Ring'), 82), rarity: 'rare' as const, mods: [fire] };
  const result = apply(sim, item, 'Void Flux', [], () => 0);
  assert.ok(result.ok, result.message);
  assert.equal(result.item.mods[0]!.group, 'ChaosResistance');
  assert.equal(result.item.mods[0]!.text, '+(24-27)% to Chaos Resistance');
  assert.equal(result.item.mods[0]!.rolls[0], 24);
  const refused = apply(sim, result.item, 'Blazing Flux', [], () => 0);
  assert.equal(refused.ok, false);
  assert.equal(refused.item, result.item);
  assert.deepEqual(refused.used, []);
  assert.match(result.message, /переброшено/u);
  const fractured = { ...item, mods: [{ ...fire, fractured: true }] };
  assert.equal(apply(sim, fractured, 'Void Flux', [], () => 0).ok, false);

  const cold = apply(sim, item, 'Chilling Flux', [], () => 0);
  assert.equal(cold.item.mods[0]!.group, 'ColdResistance');
  assert.equal(cold.item.mods[0]!.rolls[0], 41);
});

void nodeTest('Flux cannot create multiple modifiers of the same resistance type', () => {
  const fire = line(/\+\(41-45\)% to Fire Resistance$/u, 82, 45);
  const cold = line(/\+\(41-45\)% to Cold Resistance$/u, 82, 41);
  const chaos = line(/\+\(24-27\)% to Chaos Resistance$/u, 81, 24);
  const item = { ...newItem(base('Lazuli Ring'), 82), rarity: 'rare' as const, mods: [fire, cold, chaos] };

  for (const name of ['Blazing Flux', 'Chilling Flux', 'Void Flux']) {
    const refused = apply(sim, item, name, [], () => 0);
    assert.equal(refused.ok, false, name);
    assert.equal(refused.item, item);
    assert.deepEqual(refused.used, []);
  }

  const converted = apply(sim, item, 'Crackling Flux', [], () => 0);
  assert.ok(converted.ok);
  assert.equal(converted.item.mods.filter(mod => mod.group === 'LightningResistance').length, 1);
  assert.equal(converted.item.mods.length, 3);
});
