import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../../data/craft-sim.json' with { type: 'json' };
import presets from '../../data/craft-presets.json' with { type: 'json' };
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { checkCraft } from '../../../tools/poe-craft/check.ts';

const sim = data as unknown as CraftData;

void nodeTest('check_craft accepts every preset', () => {
  for (const preset of presets) {
    const bad = checkCraft(sim, preset.base, preset.level, preset.steps).filter(step => step.verdict !== 'ok');
    assert.deepEqual(bad, [], preset.title);
  }
});

void nodeTest('check_craft rejects a second essence on one item', () => {
  const steps = ['Orb of Transmutation', 'Greater Essence of the Mind', 'Perfect Essence of the Mind', 'Exalted Orb'];
  const checked = checkCraft(sim, 'Ruby Ring', 82, steps.map(use => ({ use })));
  assert.deepEqual(checked.map(step => step.verdict), ['ok', 'ok', 'impossible', 'skipped']);
});

void nodeTest('check_craft does not pass an item it does not know', () => {
  assert.equal(checkCraft(sim, 'Ruby Ring', 82, [{ use: 'Orb of Nothing' }])[0]!.verdict, 'unsupported');
});
