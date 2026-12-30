import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import { apply, craftData as data, modText, parseItem, shelf } from '../sim/index.ts';

const splendour = `Item Class: Body Armours
Rarity: Unique
Atziri's Splendour
Sacrificial Regalia
--------
Quality: +26% (augmented)
Energy Shield: 749 (augmented)
--------
Sockets: S S S S S S
--------
Item Level: 82
--------
{ Implicit Modifier — Gem }
+1 to Level of all Corrupted Skill Gems
--------
{ Unique Modifier }
Only Soul Cores can be Socketed in this item — Unscalable Value
{ Vaal Unique Modifier — Energy Shield }
+82(66-100) to maximum Energy Shield
{ Unique Modifier — Elemental, Fire, Cold, Lightning, Resistance }
+14(10-20)% to all Elemental Resistances
{ Unique Modifier — Life }
Skills from Corrupted Gems have 50% of Mana Costs Converted to Life Costs
{ Unique Modifier }
This item gains bonuses from Socketed Soul Cores as though it was also Boots — Unscalable Value
{ Unique Modifier — Energy Shield }
276(200-300)% increased Energy Shield
--------
"When you have nothing to hide,
you have nothing to fear."
- Atziri, Queen of the Vaal
--------
Corrupted`;

const site = `Item Class: Rings
Rarity: Unique
Ming's Heart
Amethyst Ring
--------
Item Level: 80
--------
+9% to Chaos Resistance (implicit)
--------
25% increased maximum Life
--------
"Lore that stays out."`;

const read = (text: string) => {
  const found = parseItem(data, text);
  assert.ok(typeof found !== 'string');

  return found;
};

void nodeTest('a pasted unique keeps its name, lines, values, quality and sockets', () => {
  const { item, unknown } = read(splendour);
  assert.deepEqual(unknown, []);
  assert.equal(item.name, 'Atziri\'s Splendour');
  assert.equal(item.rarity, 'unique');
  assert.equal(item.quality, 26);
  assert.equal(item.sockets.length, 6);
  assert.equal(item.corrupted, true);
  assert.equal(item.mods.length, 6);
  assert.equal(modText(item, item.mods[1]!), '+82 to maximum Energy Shield');
  assert.equal(item.mods[1]!.vaal, true);
  assert.match(item.flavour!, /nothing to hide/u);
});

void nodeTest('a corrupted unique offers only its augments, and only the ones it takes', () => {
  const { item } = read(splendour);
  const shelves = shelf(data, item.base.cls, item);
  const list = (name: string) => shelves.find(entry => entry.name === name)!.list;
  assert.deepEqual(list('Сферы'), ['Mirror of Kalandra']);
  assert.deepEqual(list('Эссенции'), []);
  assert.deepEqual(list('Руны'), []);
  assert.ok(list('Ядра душ').length > 0);
  assert.equal(apply(data, item, 'Divine Orb').ok, false);
  assert.equal(apply(data, item, list('Ядра душ')[0]!).ok, true);
});

void nodeTest('a unique from the trade site takes a Divine Orb and stays unique after a Vaal Orb', () => {
  const { item } = read(site);
  assert.equal(item.mods.length, 1);
  assert.equal(apply(data, item, 'Exalted Orb').ok, false);
  assert.equal(apply(data, item, 'Divine Orb').ok, true);
  for (let seed = 0; seed < 8; seed++) {
    const result = apply(data, item, 'Vaal Orb', [], () => seed / 8);
    assert.equal(result.item.rarity, 'unique');
    assert.equal(result.item.corrupted, true);
  }
});
