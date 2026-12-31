import type { CraftData } from '../sim/data.ts';

import { apply } from '../sim/engine.ts';
import { maxQuality, newItem } from '../sim/item.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;
const base = (name: string) => data.bases.find(entry => entry.name === name)!;

// Greatbow has a multiline implicit which includes +20% to Maximum Quality.
void nodeTest('maximum quality handles multiline implicits on real bow bases', () => {
  for (const name of ['Greatbow', 'Warbow']) {
    const item = newItem(base(name), 82);
    assert.equal(maxQuality(item), 40);
    const improved = apply(data, { ...item, quality: 35 }, 'Blacksmith\'s Whetstone');
    assert.ok(improved.ok);
    assert.equal(improved.item.quality, 40);
  }
});

// GGG's 1.0.0 item changes hard cap direct item quality at 50%.
// The additional line is a synthetic modifier to exercise the cap, not an in-game roll claim.
void nodeTest('maximum item quality never exceeds 50 even with accumulated modifiers', () => {
  const item = newItem(base('Refined Breach Ring'), 82);
  assert.equal(maxQuality(item), 45);
  const extra = { ...item, quality: 49, catalyst: 'Flesh Catalyst', mods: [{ affix: 'p' as const, group: 'quality-fixture', text: '+10% to Maximum Quality', rolls: [], tags: [], level: 0 }] };
  assert.equal(maxQuality(extra), 50);
  const improved = apply(data, extra, 'Flesh Catalyst');
  assert.ok(improved.ok);
  assert.equal(improved.item.quality, 50);
  assert.equal(apply(data, improved.item, 'Flesh Catalyst').ok, false);
});
