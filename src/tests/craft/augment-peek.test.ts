import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import texts from '../../data/augment-texts.json' with { type: 'json' };
import json from '../../data/craft-sim.json' with { type: 'json' };
import weights from '../../data/craft-weights.json' with { type: 'json' };
import type { CraftData } from '../../studio/crafting-sim/data.ts';
import { apply } from '../../studio/crafting-sim/engine.ts';
import { newItem } from '../../studio/crafting-sim/item.ts';

const data = { ...json, weights: weights.pages } as unknown as CraftData;

void nodeTest('the mini card of every augment has a Russian name and an effect', () => {
  const all = texts as unknown as Record<string, { ru?: string, lines: { en: string, ru: string }[] } | undefined>;
  for (const augment of data.augments) {
    const found = all[augment.name];
    assert.ok(found?.ru, augment.name);
    assert.ok(found.lines.length && found.lines.every(line => line.en && line.ru), augment.name);
  }
});

void nodeTest('Breath of Aldur rewrites fire and lightning modifiers into cold ones', () => {
  const base = data.bases.find(entry => entry.name === 'Crude Bow')!;
  const fire = data.mods.find(mod => /^Adds .+ Fire Damage$/u.test(mod.text) && mod.spawn.some(([tag, weight]) => weight > 0 && base.tags.includes(tag)))!;
  const item = { ...newItem(base, 82), rarity: 'rare' as const, sockets: [null] as (string | null)[], mods: [{ affix: fire.affix, group: fire.group, text: fire.text, rolls: [1, 2], level: fire.level, tags: fire.tags }] };
  const done = apply(data, item, 'Breath of Aldur');
  assert.ok(done.ok);
  assert.match(done.item.mods[0]!.text, /Cold Damage/u);
});
