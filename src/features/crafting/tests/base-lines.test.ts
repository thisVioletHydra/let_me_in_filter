import type { CraftData } from '../sim/data.ts';

import { affixLimit, implicitText, newItem, refreshed } from '../sim/item.ts';
import { parseItem } from '../sim/paste.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };

const data = json as unknown as CraftData;
const base = (name: string) => data.bases.find(entry => entry.name === name)!;
const rare = (name: string) => ({ base: base(name), rarity: 'rare' as const });

void nodeTest('implicits of a base move its prefix and suffix limits', () => {
  assert.deepEqual([affixLimit(rare('Lament Amulet'), 'p'), affixLimit(rare('Lament Amulet'), 's')], [2, 3]);
  assert.deepEqual([affixLimit(rare('Penumbra Amulet'), 'p'), affixLimit(rare('Penumbra Amulet'), 's')], [5, 1]);
  assert.equal(affixLimit({ base: base('Lament Amulet'), rarity: 'magic' }, 'p'), 0);
  assert.equal(affixLimit({ base: base('Penumbra Amulet'), rarity: 'magic' }, 'p'), 1);
});

void nodeTest('a base shows the skill it grants, and a choice of skills gives each item one', () => {
  assert.equal(implicitText(newItem(base('Bone Wand'), 82), 0), 'Grants Skill: Bone Blast');
  const amulet = newItem(base('Lament Amulet'), 82, () => 0);
  assert.equal(implicitText(amulet, 0), `Grants Skill: ${amulet.base.grants![0]!.en}`);
});

void nodeTest('a pasted item keeps its granted skill, level or not', () => {
  const skill = base('Lament Amulet').grants![3]!.en;
  const found = parseItem(data, `Lament Amulet\nItem Level: 82\nGrants Skill: Level 11 ${skill}\n-1 Prefix Modifier allowed`);
  assert.ok(typeof found !== 'string');
  assert.deepEqual(found.unknown, []);
  assert.equal(found.item.grant, 3);
});

void nodeTest('an item kept from an older build gets what its base has now', () => {
  const now = base('Lament Amulet');
  const old = { ...now, grants: undefined, implicits: now.implicits.slice(1), implicitsRu: now.implicitsRu.slice(1) };
  const kept = refreshed(data.bases, { ...newItem(old, 75), mods: [] }, () => 0);
  assert.equal(implicitText(kept, 0), `Grants Skill: ${now.grants![0]!.en}`);
  assert.equal(kept.level, 75);

  const ring = base('Ruby Ring');
  const rolled = newItem(ring, 82, () => 0.5);
  assert.deepEqual(refreshed(data.bases, rolled).implicitRolls, rolled.implicitRolls);
});
