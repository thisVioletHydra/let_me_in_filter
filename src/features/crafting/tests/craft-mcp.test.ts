import type { CraftData } from '../sim/data.ts';

import { checkCraft } from '../../../../tools/poe-craft/check.ts';
import { shares } from '../sim/weights.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../data/craft-sim.json' with { type: 'json' };
import presets from '../data/craft-presets.json' with { type: 'json' };
import estimates from '../data/craft-weights.json' with { type: 'json' };

const sim = data as unknown as CraftData;

void nodeTest('check_craft accepts every preset', () => {
  for (const preset of presets) {
    const checked = checkCraft(sim, preset.base, preset.level, preset.steps, preset.magicMod, preset.magicSuffix);
    const targeted = preset.steps.some(step => 'target' in step);
    const bad = checked.filter(step => step.verdict !== 'ok' && (!targeted || step.verdict !== 'sometimes'));
    assert.deepEqual(bad, [], preset.title);
    if (targeted)
      assert.ok(checked.some(step => step.verdict === 'sometimes'), 'Stochastic precursor misses must not be reported as guaranteed.');
  }
});

void nodeTest('check_craft rejects a second essence on one item', () => {
  const steps = ['Orb of Transmutation', 'Greater Essence of the Mind', 'Perfect Essence of the Mind', 'Exalted Orb'];
  const checked = checkCraft(sim, 'Ruby Ring', 82, steps.map(use => ({ use })));
  assert.deepEqual(checked.map(step => step.verdict), ['ok', 'ok', 'impossible', 'skipped']);
});

void nodeTest('a second essence stays impossible after other orbs, and opens only if the crafted mod was removed', () => {
  const verdicts = (steps: string[]) => checkCraft(sim, 'Ruby Ring', 82, steps.map(use => ({ use }))).map(step => step.verdict);
  const start = ['Orb of Transmutation', 'Greater Essence of the Mind'];
  assert.equal(verdicts([...start, 'Exalted Orb', 'Chaos Orb', 'Perfect Essence of the Mind'])[4], 'sometimes');
  assert.equal(verdicts([...start, 'Exalted Orb', 'Perfect Essence of the Mind'])[3], 'impossible');
  assert.equal(verdicts([...start, 'Orb of Annulment', 'Perfect Essence of the Mind'])[3], 'sometimes');
});

void nodeTest('an infuser never takes quality above 50%', () => {
  const steps = [...Array.from({ length: 9 }, () => ({ use: 'Flesh Catalyst' })), ...Array.from({ length: 6 }, () => ({ use: 'Vaal Catalysing Infuser' }))];
  const checked = checkCraft(sim, 'Refined Breach Ring', 82, steps);
  assert.equal(checked.at(-1)!.verdict, 'impossible');
});

void nodeTest('check_craft does not pass an item it does not know', () => {
  assert.equal(checkCraft(sim, 'Ruby Ring', 82, [{ use: 'Orb of Nothing' }])[0]!.verdict, 'unsupported');
});

void nodeTest('approximate weights cover ordinary bases and make heavy modifiers more common', () => {
  const ring = sim.bases.find(base => base.name === 'Ruby Ring')!;
  const list = shares(sim.mods, estimates, ring, 82)!;
  const total = list.filter(row => row.affix === 'p').reduce((sum, row) => sum + row.share, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);

  const suffixes = list.filter(row => row.affix === 's');
  const fire = suffixes.find(row => row.text.includes('Fire Resistance'))!;
  const chaos = suffixes.find(row => row.text.includes('Chaos Resistance'))!;
  assert.ok(fire.share > chaos.share * 2);
});
