import { apply, craftData, modText, parseItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import nodeTest from 'node:test';

// Advanced clipboard copy supplied by the owner, not a synthetic roll or website listing.
const clipboard = `Item Class: Talismans
Rarity: Unique
You cannot use this item. Its stats will be ignored
--------
The Flesh Poppet
Vicious Talisman
--------
Quality: +20% (augmented)
Physical Damage: 148-242 (augmented)
Lightning Damage: 3-56 (lightning)
Critical Hit Chance: 8.00%
Attacks per Second: 1.48 (augmented)
--------
Requires: Level 40, 47 Str, 34 Int
--------
Sockets: S S S
--------
Item Level: 80
--------
{ Corruption Enhancement — Damage, Elemental, Lightning, Attack }
Adds 3(1-3) to 56(41-61) Lightning Damage
--------
8% increased Skill Speed (rune)
+80 to maximum Life (rune)
5% increased Attack Speed (rune)
--------
{ Unique Modifier — Damage, Physical, Attack }
90(90-120)% increased Physical Damage
{ Unique Modifier — Attack, Speed }
13(7-13)% increased Attack Speed
{ Vaal Unique Modifier — Damage, Physical, Attack }
Adds 22(19-23) to 34(29-37) Physical Damage
{ Unique Modifier — Aura }
38(40-30)% reduced Presence Area of Effect
{ Unique Modifier }
Copy a random Modifier from each enemy in your Presence when
you Shapeshift to an Animal form
Modifiers gained this way are lost after 30 seconds or when you next Shapeshift — Unscalable Value
--------
Long ago, the witches of the Azak Tribe learned
how to tap into the flow of Vivid lifeforce to
'cooperate' with their enemies... forcefully.
--------
Twice Corrupted`;

function read(text = clipboard) {
  const result = parseItem(craftData, text);
  assert.ok(typeof result !== 'string', String(result));

  return result.item;
}

void nodeTest('full copy: equipment warning is not the unique name; tier, quality and base survive', () => {
  const item = read();
  assert.deepEqual([item.name, item.base.name, item.rarity, item.level, item.quality], ['The Flesh Poppet', 'Vicious Talisman', 'unique', 80, 20]);
});

void nodeTest('enhancement is separate from exactly five explicit mods; actual cultivated roll stays unchanged', () => {
  const item = read();
  assert.equal(item.enchant, 'Adds 3 to 56 Lightning Damage');
  assert.equal(item.mods.length, 5);
  assert.deepEqual(item.mods.filter(mod => mod.vaal).map(mod => modText(item, mod)), ['Adds 22 to 34 Physical Damage']);
  assert.match(modText(item, item.mods.at(-1)!), /next Shapeshift/u);
});

void nodeTest('three rune bonuses and corruption status are not mistaken for flavour or extra explicit mods', () => {
  const item = read();
  assert.equal(item.corrupted, true);
  assert.equal(item.twiceCorrupted, true);
  assert.equal(item.sockets.length, 3);
  assert.deepEqual(item.sockets, ['Greater Rune of Alacrity', 'Rune of Vitality', 'Soul Core of Quipolatl']);
  assert.doesNotMatch(item.flavour ?? '', /maximum Life|increased Skill Speed|increased Attack Speed|Twice Corrupted|Lightning Damage/u);
  assert.match(item.flavour ?? '', /witches of the Azak Tribe/u);
});

void nodeTest('an already twice-corrupted talisman cannot be double-corrupted again; refusal leaves item untouched', () => {
  const item = read();
  const before = structuredClone(item);
  const result = apply(craftData, item, "Architect's Orb");
  assert.equal(result.ok, false);
  assert.deepEqual(result.item, before);
  assert.deepEqual(item, before);
});

void nodeTest('neither a fresh nor a mirrored item can be double corrupted', () => {
  for (const status of ['', 'Mirrored']) {
    const item = read(clipboard.replace('Twice Corrupted', status));
    assert.equal(apply(craftData, item, "Architect's Orb").ok, false);
  }
});
