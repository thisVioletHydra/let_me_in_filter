import type { CraftData } from '../sim/data.ts';

import { affixLimit, implicitText, newItem, refreshed } from '../sim/item.ts';
import { parseItem } from '../sim/paste.ts';
import { apply } from '../sim/engine.ts';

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
  assert.deepEqual([affixLimit({ base: base('Penumbra Amulet'), rarity: 'magic' }, 'p'), affixLimit({ base: base('Penumbra Amulet'), rarity: 'magic' }, 's')], [3, 0]);
});

// The game's glossary Changes to Allowed Modifier Count explicitly includes a +1 suffix Magic example.
void nodeTest('additional Magic affix slots are available to Augmentation and have a cap', () => {
  const random = () => 0;
  const prefix = base('Penumbra Amulet');
  let item = newItem(prefix, 82, random);
  const transmute = apply(data, item, 'Orb of Transmutation', [], random);
  assert.ok(transmute.ok);
  item = transmute.item;

  for (let n = 0; n < 2; n++) {
    const augmentation = apply(data, item, 'Orb of Augmentation', [], random);
    assert.ok(augmentation.ok);
    item = augmentation.item;
  }

  assert.equal(item.rarity, 'magic');
  assert.deepEqual(item.mods.map(mod => mod.affix), ['p', 'p', 'p']);
  const exceeded = apply(data, item, 'Orb of Augmentation', [], random);
  assert.equal(exceeded.ok, false);
  assert.deepEqual(exceeded.item, item);
});

void nodeTest('an increased suffix limit applies to both rarities', () => {
  const extra = { ...base('Gold Amulet'), implicits: ['+1 Suffix Modifier allowed'] };
  assert.deepEqual([affixLimit({ base: extra, rarity: 'magic' }, 'p'), affixLimit({ base: extra, rarity: 'magic' }, 's')], [1, 2]);
  assert.deepEqual([affixLimit({ base: extra, rarity: 'rare' }, 'p'), affixLimit({ base: extra, rarity: 'rare' }, 's')], [3, 4]);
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
