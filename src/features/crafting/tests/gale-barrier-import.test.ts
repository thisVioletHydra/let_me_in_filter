import { craftData as data, modText, newItem, parseItem, pool } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const header = `Gale BarrierVoodoo Focus
Focus
Energy Shield: 34
Item Level: 33
Requires: Level 52, 48 Int`;
const properties = (`15% more Spell Damage
49% increased Critical Hit Chance for Spells
18% increased Critical Spell Damage Bonus
+1 to Level of all Spell Skills
8% increased Curse Magnitudes
Gain 10% of Elemental Damage as Extra Cold Damage
30% increased Cast Speed`).split('\n');
const source = [header, ...properties, '~b/o 38 divine'].join('\n');

function read(text: string) {
  const result = parseItem(data, text);

  assert.ok(typeof result !== 'string', String(result));

  return result;
}

void test('workshop imports exact Gale Barrier listing without losing observed numeric rolls', () => {
  const { item, unknown } = read(source);

  assert.equal(item.base.name, 'Voodoo Focus');
  assert.equal(item.rarity, 'rare');
  assert.equal(item.level, 33);
  assert.equal(item.quality, 0);
  assert.deepEqual(unknown, []);
  assert.equal(item.mods.length, 6);
  assert.equal(item.mods.filter(mod => mod.affix === 'p').length, 3);
  assert.equal(item.mods.filter(mod => mod.affix === 's').length, 3);

  const actual = item.mods.flatMap(mod => modText(item, mod).split('\n'));

  for (const property of properties)
    assert.ok(actual.includes(property), `missing: ${property}`);
});

void test('reading a trade listing does not change the natural pool or invent a modifier', () => {
  const base = data.bases.find(entry => entry.name === 'Voodoo Focus');

  assert.ok(base);
  const fresh = newItem(base, 33, () => .5);
  const natural = () => pool(data, fresh).map(mod => [mod.group, mod.level, mod.text]);
  const before = natural();
  const unsupported = '37% increased Imaginary Focus Power';
  const result = read(source.replace('~b/o', unsupported + '\n~b/o'));

  assert.ok(result.unknown.includes(unsupported));
  assert.ok(!result.item.mods.some(mod => modText(result.item, mod).includes('Imaginary')));
  assert.deepEqual(natural(), before);
});
