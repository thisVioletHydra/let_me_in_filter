import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import json from '../data/craft-sim.json' with { type: 'json' };
import weights from '../data/craft-weights.json' with { type: 'json' };
import type { CraftData } from '../sim/data.ts';
import { apply } from '../sim/engine.ts';
import { implicitText, modText, newItem } from '../sim/item.ts';
import { parseItem } from '../sim/paste.ts';
import type { Pasted } from '../sim/paste.ts';
import { reveal } from '../sim/reveal.ts';
import { itemStats } from '../sim/stats.ts';

const data = { ...json, weights: weights.pages } as unknown as CraftData;
// The owner's example, copied from the trade site.
const boots = `Ghoul HoofLuxurious Slippers
Boots
Quality: +20%
Energy Shield: 171
Item Level: 82
Requires: Level 70, 93 Int
18% increased Armour, Evasion and Energy Shield
Bonded: +20 to maximum Life
Bonded: +20 to maximum Mana
Cannot be Frozen
35% increased Movement Speed
+33% to Cold Resistance
+312 to Stun Threshold
+149 to maximum Life
77% increased Energy Shield
+33% total Resistance
+149 total maximum Life
35% increased Movement Speed`;

void nodeTest('boots from the trade site become the same item', () => {
  const found = parseItem(data, boots) as Pasted;
  assert.equal(found.item.base.name, 'Luxurious Slippers');
  assert.equal(found.item.quality, 20);
  assert.deepEqual(found.item.sockets, ['Greater Iron Rune']);
  assert.deepEqual(found.unknown, []);
  assert.deepEqual(found.item.mods.filter(mod => mod.blood).map(mod => mod.text), ['Cannot be Frozen']);
  const texts = found.item.mods.map(mod => `${mod.affix} ${modText(found.item, mod)}`).sort();
  assert.deepEqual(texts, ['p +149 to maximum Life', 'p 35% increased Movement Speed', 'p 77% increased Energy Shield', 's +312 to Stun Threshold', 's +33% to Cold Resistance', 's Cannot be Frozen']);
  assert.equal((itemStats(data, found.item) as { shield: number }).shield, 171);
});

void nodeTest('the boots lose a suffix to the omen and take a desecrated one from a rib', () => {
  const { item } = parseItem(data, boots) as Pasted;
  const annulled = apply(data, item, 'Orb of Annulment', ['Omen of Dextral Annulment']);
  assert.ok(annulled.ok);
  assert.equal(annulled.item.mods.filter(mod => mod.affix === 'p').length, 3);
  assert.equal(annulled.item.mods.filter(mod => mod.affix === 's').length, 2);
  const boned = apply(data, annulled.item, 'Preserved Rib', ['Omen of Dextral Necromancy']);
  assert.ok(boned.ok, boned.message);
  assert.equal(boned.item.mods.find(mod => mod.hidden)?.affix, 's');
  assert.ok(reveal(data, boned.item).ok);
});

void nodeTest('the text of the game with its marks is read too', () => {
  const found = parseItem(data, `Item Class: Boots
Rarity: Rare
Ghoul Hoof
Luxurious Slippers
--------
Item Level: 82
--------
18% increased Armour, Evasion and Energy Shield (rune)
--------
+149(140-159) to maximum Life
+33% to Cold Resistance
--------
Corrupted`) as Pasted;
  assert.deepEqual([found.item.sockets, found.item.mods.length, found.item.corrupted, found.unknown], [['Greater Iron Rune'], 2, true, []]);
});

void nodeTest('a vial gives the chosen suffix up for a mark, once', () => {
  const { item } = parseItem(data, boots.replace('Cannot be Frozen\n', '')) as Pasted;
  const target = item.mods.findIndex(mod => mod.affix === 's');
  assert.equal(apply(data, item, 'Bloodvial of Eldra', []).ok, false);
  const marked = apply(data, item, 'Bloodvial of Eldra', [], Math.random, target);
  assert.ok(marked.ok, marked.message);
  assert.equal(marked.item.mods[target]!.blood, true);
  assert.equal(apply(data, marked.item, 'Bloodvial of Eldra', [], Math.random, target).ok, false);
});

void nodeTest('a forgemark replaces the chosen modifier, the bench turns it into a fractured one', () => {
  const { item } = parseItem(data, boots.replace('Cannot be Frozen\n', '')) as Pasted;
  const marked = apply(data, item, 'Incurable Hide', [], Math.random, 0);
  assert.ok(marked.ok, marked.message);
  assert.equal(marked.item.mods[0]!.forge, 'Greater Forgemark');
  const forged = apply(data, marked.item, 'Reforging Bench');
  assert.ok(forged.ok, forged.message);
  assert.equal(forged.item.mods[0]!.fractured, true);
  assert.equal(forged.item.mods[0]!.affix, item.mods[0]!.affix);
  assert.equal(apply(data, forged.item, 'Incurable Hide', [], Math.random, 1).ok, false);
});

// The owner's ring, the advanced copy of the game (Ctrl+Alt+C).
const ring = `Item Class: Rings
Rarity: Rare
Foe Turn
Lazuli Ring
--------
Item Level: 80
--------
{ Implicit Modifier — Mana }
+30(20-30) to maximum Mana
--------
{ Fractured Crafted Prefix Modifier "Breachlord's" (Tier: 1) }
+20% to Maximum Quality — Unscalable Value
{ Suffix Modifier "of Legerdemain" (Tier: 1) — Caster, Speed }
20(19-20)% increased Cast Speed
{ Suffix Modifier "of Rage" (Tier: 1) — Caster, Critical }
17(14-17)% increased Critical Spell Damage Bonus
{ Suffix Modifier "of Disaster" (Tier: 1) — Caster, Critical }
15(13-15)% increased Critical Hit Chance for Spells
--------
Fractured Item`;

void nodeTest('the advanced copy of a ring keeps the affixes and the marks from the braces', () => {
  const found = parseItem(data, ring) as Pasted;
  assert.deepEqual(found.unknown, []);
  assert.equal(found.item.base.name, 'Lazuli Ring');
  assert.deepEqual(found.item.mods.map(mod => mod.affix), ['p', 's', 's', 's']);
  assert.ok(found.item.mods[0]!.fractured && found.item.mods[0]!.crafted);
  assert.deepEqual(found.item.mods.slice(1).map(mod => modText(found.item, mod)), ['20% increased Cast Speed', '17% increased Critical Spell Damage Bonus', '15% increased Critical Hit Chance for Spells']);
});

// The owner's report: the suffix said the same as the implicit and was lost.
const loop = `Rapture LoopAmethyst Ring
Ring
Item Level: 79
Requires: Level 44
+8% to Chaos Resistance
25% increased Spell Damage
+86 to maximum Mana
13% increased Critical Hit Chance for Spells
17% increased Critical Spell Damage Bonus
+8% to Chaos Resistance
~b/o 1 chaos`;

void nodeTest('a modifier that says the same as the implicit is kept, the kind and the price are not', () => {
  const found = parseItem(data, loop) as Pasted;

  assert.deepEqual(found.unknown, []);
  assert.deepEqual(found.item.mods.map(mod => mod.affix).sort(), ['p', 'p', 's', 's', 's']);
  assert.ok(found.item.mods.some(mod => mod.text.includes('to Chaos Resistance')));
  // A single such line is the implicit itself.
  const bare = parseItem(data, loop.replace('\n+8% to Chaos Resistance\n~', '\n~')) as Pasted;
  assert.equal(bare.item.mods.length, 4);
});

void nodeTest('an implicit shows the number of the pasted item and of a new one, not its range', () => {
  const found = parseItem(data, `Ruby Ring\nItem Level: 80\n+23% to Fire Resistance`) as Pasted;
  assert.equal(implicitText(found.item, 0), '+23% to Fire Resistance');
  assert.equal(implicitText(newItem(found.item.base, 80, () => 0), 0), '+20% to Fire Resistance');
});
