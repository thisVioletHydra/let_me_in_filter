import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import data from '../../data/craft-sim.json' with { type: 'json' };
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { make, newItem, pool } from '../../studio/crafting-sim/item.ts';
import { tierHint, tierOf } from '../../studio/crafting-sim/tiers.ts';

const sim = data as unknown as CraftData;
const base = sim.bases.find(entry => entry.name === 'Breach Ring')!;

void nodeTest('tiers count from the best one, and a low item level says what it lacks', () => {
  const life = (level: number) => pool(sim, { ...newItem(base, level), rarity: 'rare' }, 'p').filter(mod => mod.group === 'IncreasedLife').sort((a, b) => b.level - a.level);
  const all = life(100);
  assert.equal(tierOf(sim, newItem(base, 100), make(all[0]!, () => 0))!.tier, 1);
  assert.equal(tierOf(sim, newItem(base, 100), make(all.at(-1)!, () => 0))!.tier, all.length);

  const low = life(20);
  assert.ok(low.every(mod => mod.level <= 20));
  const found = tierOf(sim, newItem(base, 20), make(low[0]!, () => 0))!;
  assert.equal(found.tier, all.length - low.length + 1);
  assert.equal(found.best, found.tier);
  assert.match(tierHint(found, 20), new RegExp(`для T1 нужен ilvl ${all[0]!.level}`, 'u'));
});
