import assert from 'node:assert/strict';
import nodeTest from 'node:test';

import { apply, craftData as data, originsOf, parseItem, tierOf } from '../sim/index.ts';

const read = (text: string) => {
  const found = parseItem(data, text);
  assert.ok(typeof found !== 'string');

  return found;
};

void nodeTest('a line remembers the currency and omens that made it, through a Divine Orb', () => {
  const white = read('Rarity: Normal\nSirenscale Gloves\nItem Level: 82').item;
  const rare = apply(data, white, 'Orb of Alchemy').item;
  assert.ok(rare.mods.every(mod => originsOf(mod).join() === 'Orb of Alchemy'));
  const more = apply(data, rare, 'Exalted Orb', ['Omen of Greater Exaltation']).item;
  const added = more.mods.filter(mod => originsOf(mod)[0] === 'Exalted Orb');
  assert.equal(added.length, 2);
  assert.equal(originsOf(added[0]!).length, 2);
  const divine = apply(data, more, 'Divine Orb').item;
  assert.deepEqual(divine.mods.map(originsOf), more.mods.map(originsOf));
});

void nodeTest('a pasted ring knows the Genesis Tree and guesses nothing else', () => {
  const { item, unknown } = read('Rarity: Rare\nGrim Coil\nAmethyst Ring\nItem Level: 82\n39% increased Spell Damage (fractured)\n29% increased Critical Spell Damage Bonus\n+80 to maximum Life');
  assert.deepEqual(unknown, []);
  const of = (words: string) => originsOf(item.mods.find(mod => mod.text.includes(words))!);
  assert.deepEqual(of('Spell Damage'), ['The Genesis Tree', 'Fractured']);
  assert.deepEqual(of('Critical Spell'), ['The Genesis Tree']);
  assert.deepEqual(of('maximum Life'), []);
  const spell = item.mods.find(mod => mod.text === '(35-39)% increased Spell Damage')!;
  assert.deepEqual(tierOf(data, item, spell)!.ladder.map(row => row.level), [82, 71, 63, 55, 46, 31, 20, 9]);
});
