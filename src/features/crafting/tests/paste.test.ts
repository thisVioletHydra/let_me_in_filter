import type { CraftData } from '../sim/data.ts';
import type { Pasted } from '../sim/paste.ts';

import { apply } from '../sim/engine.ts';
import { implicitText, modText, newItem, pool } from '../sim/item.ts';
import { tierOf } from '../sim/tiers.ts';
import { parseItem } from '../sim/paste.ts';
import { reveal } from '../sim/reveal.ts';
import { itemStats } from '../sim/stats.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';
import json from '../data/craft-sim.json' with { type: 'json' };
import weights from '../data/craft-weights.json' with { type: 'json' };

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

// The owner's ring in the game: bone, mark, bench. The emulator goes the same way.
const spiral = [
  "Item Class: Rings\nRarity: Rare\nOblivion Spiral\nUnset Ring\n--------\nRequires: Level 52\n--------\nItem Level: 70\n--------\n{ Implicit Modifier }\nGrants 1 additional Skill Slot\n--------\n{ Prefix Modifier \"Incanter's\" (Tier: 1) — Damage, Caster }\n26(26-29)% increased Spell Damage\n{ Prefix Modifier \"Sagacious\" (Tier: 1) — Mana, Caster }\n22(19-22)% increased Mana Cost Efficiency of Spells\n{ Desecrated Prefix Modifier \"Amanamu's\" (Tier: 1) — Damage, Minion }\nMinions deal 20(15-25)% increased Damage if you've Hit Recently\n{ Suffix Modifier \"of Calamity\" (Tier: 1) — Caster, Critical }\n16(16-18)% increased Critical Hit Chance for Spells\n{ Suffix Modifier \"of Fury\" (Tier: 1) — Caster, Critical }\n18(18-21)% increased Critical Spell Damage Bonus\n",
  "Item Class: Rings\nRarity: Rare\nOblivion Spiral\nUnset Ring\n--------\nRequires: Level 52\n--------\nItem Level: 70\n--------\n{ Implicit Modifier }\nGrants 1 additional Skill Slot\n--------\n{ Prefix Modifier \"Incanter's\" (Tier: 1) — Damage, Caster }\n26(26-29)% increased Spell Damage\n{ Prefix Modifier \"Sagacious\" (Tier: 1) — Mana, Caster }\n22(19-22)% increased Mana Cost Efficiency of Spells\n{ Prefix Modifier \"\" (Tier: 1) }\nGreater Forgemark — Unscalable Value\n{ Suffix Modifier \"of Calamity\" (Tier: 1) — Caster, Critical }\n16(16-18)% increased Critical Hit Chance for Spells\n{ Suffix Modifier \"of Fury\" (Tier: 1) — Caster, Critical }\n18(18-21)% increased Critical Spell Damage Bonus\n",
  "Item Class: Rings\nRarity: Rare\nOblivion Spiral\nUnset Ring\n--------\nRequires: Level 52\n--------\nItem Level: 70\n--------\n{ Implicit Modifier }\nGrants 1 additional Skill Slot\n--------\n{ Fractured Prefix Modifier \"Volcanic\" (Tier: 2) — Damage, Elemental, Fire }\n30(29-34)% increased Fire Damage\n{ Prefix Modifier \"Incanter's\" (Tier: 1) — Damage, Caster }\n26(26-29)% increased Spell Damage\n{ Prefix Modifier \"Sagacious\" (Tier: 1) — Mana, Caster }\n22(19-22)% increased Mana Cost Efficiency of Spells\n{ Suffix Modifier \"of Calamity\" (Tier: 1) — Caster, Critical }\n16(16-18)% increased Critical Hit Chance for Spells\n{ Suffix Modifier \"of Fury\" (Tier: 1) — Caster, Critical }\n18(18-21)% increased Critical Spell Damage Bonus\n--------\nFractured Item\n"
];

void nodeTest('the ring is read before the mark, with it and after the bench', () => {
  const [before, marked, done] = spiral.map(text => parseItem(data, text) as Pasted);

  for (const found of [before!, marked!, done!])
    assert.deepEqual([found.unknown, found.item.mods.length], [[], 5]);

  assert.ok(before!.item.mods.some(mod => mod.desecrated));
  const at = marked!.item.mods.findIndex(mod => mod.forge === 'Greater Forgemark');
  assert.equal(marked!.item.mods[at]!.affix, 'p');
  const fire = done!.item.mods.find(mod => mod.fractured)!;
  assert.deepEqual([fire.affix, fire.text, fire.rolls], ['p', '(29-34)% increased Fire Damage', [30]]);
  assert.equal(tierOf(data, done!.item, fire)!.tier, 2);
  // The game writes «Tier 1» on every Genesis Tree line; the ladder by item level puts 26—29 third.
  const spell = done!.item.mods.find(mod => mod.text === '(26-29)% increased Spell Damage')!;
  assert.deepEqual([tierOf(data, done!.item, spell)!.tier, tierOf(data, done!.item, spell)!.grown], [3, true]);
  // The bench can give that very line at this item level.
  assert.ok(pool(data, marked!.item, 'p').some(entry => entry.text === fire.text && entry.level >= 35));
  const reforged = apply(data, marked!.item, 'Reforging Bench');
  assert.equal(reforged.item.mods[at]!.fractured, true);
  assert.equal(reforged.item.mods[at]!.affix, 'p');
});

const loath = `Item Class: Rings
Rarity: Rare
Loath Band
Sapphire Ring
--------
Requires: Level 56
--------
Item Level: 75
--------
{ Implicit Modifier — Elemental, Cold, Resistance }
+21(20-30)% to Cold Resistance
--------
{ Prefix Modifier "Deliberate" (Tier: 5) — Attack }
+90(85-123) to Accuracy Rating
{ Prefix Modifier "Glyphic" (Tier: 1) — Damage, Caster }
34(30-34)% increased Spell Damage
{ Suffix Modifier "of Fury" (Tier: 1) — Caster, Critical }
20(18-21)% increased Critical Spell Damage Bonus
{ Suffix Modifier "of Disaster" (Tier: 1) — Caster, Critical }
14(13-15)% increased Critical Hit Chance for Spells
--------
Note: ~b/o 5 chaos`;

void nodeTest('a ring of item level 75 has the second step of the Genesis spell damage, the note is skipped', () => {
  const found = parseItem(data, loath) as Pasted;
  assert.deepEqual([found.unknown, found.item.mods.length, implicitText(found.item, 0)], [[], 4, '+21% to Cold Resistance']);
  const tiers = found.item.mods.map(mod => [mod.text, tierOf(data, found.item, mod)!.tier]);
  assert.deepEqual(tiers.find(([text]) => String(text).includes('Spell Damage')), ['(30-34)% increased Spell Damage', 2]);
  assert.equal(tiers.find(([text]) => String(text).includes('Accuracy'))![1], 5);
});

const lash = `Tempest LashWide Belt
Belt
Item Level: 82
Requires: Level 65
Has 2 Charm Slots
21% increased Flask Charges gained
+125 to maximum Life
34% increased Flask Mana Recovery rate
+35 to Strength
+54% to Lightning Resistance
+32% to Chaos Resistance
29% increased Explicit Resistance Modifier magnitudes
+86% total Resistance
+32% total to Chaos Resistance
+35 total to Strength`;

void nodeTest('resistances made stronger by the alloy are read back, shown stronger, and drop with it', () => {
  const found = parseItem(data, lash) as Pasted;
  assert.deepEqual(found.unknown, []);
  assert.deepEqual(found.item.mods.map(mod => mod.affix).sort(), ['p', 'p', 'p', 's', 's', 's']);
  const line = (part: string) => found.item.mods.find(mod => mod.text.includes(part))!;
  assert.deepEqual([line('Lightning Resistance').rolls, line('Chaos Resistance').rolls], [[42], [25]]);
  assert.equal(modText(found.item, line('Lightning Resistance')), '+54% to Lightning Resistance');
  assert.equal(modText(found.item, line('Chaos Resistance')), '+32% to Chaos Resistance');
  assert.equal(modText(found.item, line('Strength')), '+35 to Strength');
  const without = { ...found.item, mods: found.item.mods.filter(mod => !mod.text.includes('magnitudes')) };
  assert.equal(modText(without, line('Lightning Resistance')), '+42% to Lightning Resistance');
});
