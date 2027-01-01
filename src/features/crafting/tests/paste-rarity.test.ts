import { apply, craftData as data, modText, parseItem } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import fsPromises from 'node:fs/promises';

// Exact copy the owner supplied from the trade card, whose title is actually blue.
const tradeMagic = `Mage's Sacred Focus

Focus

Energy Shield: 81

---

Item Level: 80

Requires: Level 75, 107 Int

---

+1 to Level of all Spell Skills

---

~b/o 1 divine`;

function parse(source: string) {
  const result = parseItem(data, source);

  assert.ok(typeof result !== 'string', String(result));

  return result;
}

void test('the exact trade copy preserves the blue focus and allows magic-only upgrade', () => {
  const { item, unknown } = parse(tradeMagic);

  assert.deepEqual(unknown, []);
  assert.equal(item.base.name, 'Sacred Focus');
  assert.equal(item.level, 80);
  assert.equal(item.rarity, 'magic');
  assert.deepEqual(item.mods.map(mod => [mod.affix, modText(item, mod)]), [['p', '+1 to Level of all Spell Skills']]);
  const upgraded = apply(data, item, 'Greater Essence of Seeking', [], () => .1);

  assert.ok(upgraded.ok, upgraded.message);
  assert.equal(upgraded.item.rarity, 'rare');
  assert.ok(upgraded.item.mods.some(mod => modText(upgraded.item, mod) === '+1 to Level of all Spell Skills'));
});

void test('trade magic title with prefix and suffix infers magic', () => {
  const dual = tradeMagic.replace("Mage's Sacred Focus", "Mage's Sacred Focus of Ardour").replace('+1 to Level of all Spell Skills', '+1 to Level of all Spell Skills\n21% increased Energy Shield Recharge Rate');
  const { item, unknown } = parse(dual);

  assert.deepEqual(unknown, []);
  assert.equal(item.rarity, 'magic');
  assert.deepEqual(item.mods.map(mod => mod.affix).sort(), ['p', 's']);
});

void test('trade magic title with just a suffix infers magic', () => {
  const copy = tradeMagic.replace("Mage's Sacred Focus", 'Sacred Focus of Ardour').replace('+1 to Level of all Spell Skills', '21% increased Energy Shield Recharge Rate');
  const { item, unknown } = parse(copy);

  assert.deepEqual(unknown, []);
  assert.equal(item.rarity, 'magic');
  assert.deepEqual(item.mods.map(mod => mod.affix), ['s']);
});

void test('verified cast speed suffix infers magic but a mismatched affix name does not', () => {
  const copied = tradeMagic.replace("Mage's Sacred Focus", 'Sacred Focus of Prestidigitation').replace('+1 to Level of all Spell Skills', '25% increased Cast Speed');
  const valid = parse(copied);

  assert.deepEqual(valid.unknown, []);
  assert.equal(valid.item.rarity, 'magic');
  assert.deepEqual(valid.item.mods.map(mod => mod.affix), ['s']);
  const invalid = parse(copied.replace('of Prestidigitation', 'of Ardour'));

  assert.deepEqual(invalid.unknown, []);
  assert.equal(invalid.item.rarity, 'rare');
});

void test('one-mod named rare trade items stay rare, even if the mod count fits magic', () => {
  for (const header of ['Doom SpellSacred Focus', 'Doom Spell\nSacred Focus']) {
    const { item, unknown } = parse(tradeMagic.replace("Mage's Sacred Focus", header));

    assert.deepEqual(unknown, []);
    assert.equal(item.rarity, 'rare');
    assert.equal(item.mods.length, 1);
  }
});

void test('explicit rarity overrides inferred title and affix count', () => {
  for (const rarity of ['Rare', 'Magic']) {
    const { item, unknown } = parse('Item Class: Foci\nRarity: ' + rarity + '\n' + tradeMagic);

    assert.deepEqual(unknown, []);
    assert.equal(item.rarity, rarity.toLowerCase());
    assert.equal(item.mods.length, 1);
  }

  const unique = parse('Item Class: Foci\nRarity: Unique\n' + tradeMagic.replace("Mage's Sacred Focus", "Mage's Sacred Focus\nSacred Focus"));

  assert.equal(unique.item.rarity, 'unique');
});

void test('a bare normal trade base and explicit normal copy remain normal', () => {
  const normal = tradeMagic.replace("Mage's Sacred Focus", 'Sacred Focus').replace('+1 to Level of all Spell Skills\n', '');

  for (const copy of [normal, 'Item Class: Foci\nRarity: Normal\n' + normal]) {
    const { item, unknown } = parse(copy);

    assert.deepEqual(unknown, []);
    assert.equal(item.rarity, 'normal');
    assert.equal(item.mods.length, 0);
  }
});

const druidicTrade = await fsPromises.readFile(new URL('./fixtures/druidic-focus-trade.txt', import.meta.url), 'utf8');
const spellLevel = '+1 to Level of all Spell Skills';
const spellCrit = '57% increased Critical Hit Chance for Spells';

void test('the full Druidic Focus listing imports both affixes as a magic pair and accepts a Regal Orb', () => {
  const plain = druidicTrade.replace(/^\\\n/u, '').replace('\\~b/o', '~b/o');

  for (const source of [druidicTrade, plain, plain.split('~b/o')[0]!]) {
    const { item, unknown } = parse(source);

    assert.equal(item.base.name, 'Druidic Focus');
    assert.equal(item.level, 79);
    assert.equal(item.rarity, 'magic');
    assert.deepEqual(unknown, []);
    assert.deepEqual(item.mods.map(mod => [mod.affix, modText(item, mod)]), [['p', spellLevel], ['s', spellCrit]]);
    const upgraded = apply(data, item, 'Regal Orb', [], () => .4);

    assert.ok(upgraded.ok, upgraded.message);
    assert.equal(upgraded.item.rarity, 'rare');
    assert.equal(upgraded.item.mods.length, 3);
    assert.ok([spellLevel, spellCrit].every(line => upgraded.item.mods.some(mod => modText(upgraded.item, mod) === line)));
  }
});

void test('cleaning a listing footer cannot turn a named rare into a magic pair or hide an unknown real modifier', () => {
  const named = druidicTrade.replace("Mage's Druidic Focus of Ruin", 'Behemoth Spell\nDruidic Focus');
  const rare = parse(named);

  assert.equal(rare.item.rarity, 'rare');
  assert.equal(rare.item.mods.length, 2);
  assert.deepEqual(rare.unknown, []);
  const unknownMod = '25% increased Unrecognised Power';
  const ambiguous = parse(druidicTrade.replace(spellCrit, spellCrit + '\n' + unknownMod));

  assert.deepEqual(ambiguous.unknown, [unknownMod]);
  assert.equal(ambiguous.item.rarity, 'rare');
});

void test('Russian bare base names select the correct workshop item without generating affixes', () => {
  for (const [name, expected] of [['Друидский фокус', 'Druidic Focus'], ['Алый амулет', 'Crimson Amulet']]) {
    const { item, unknown } = parse(name);

    assert.equal(item.base.name, expected);
    assert.equal(item.rarity, 'normal');
    assert.deepEqual(item.mods, []);
    assert.deepEqual(unknown, []);
  }
});

void test('Russian client magic clipboard preserves rarity, exact affixes, rolls and item level', async () => {
  const raw = await fsPromises.readFile(new URL('./fixtures/druidic-focus-ru.txt', import.meta.url), 'utf8');
  const { item, unknown } = parse(raw.replaceAll('\n', '\r\n'));

  assert.equal(item.base.name, 'Druidic Focus');
  assert.equal(item.rarity, 'magic');
  assert.equal(item.level, 79);
  assert.equal(item.quality, 20);
  assert.deepEqual(unknown, []);
  assert.deepEqual(item.mods.map(mod => [mod.affix, modText(item, mod)]), [
    ['p', '+1 to Level of all Spell Skills'],
    ['s', '57% increased Critical Hit Chance for Spells'],
  ]);
});

void test('Russian rare is not downgraded and unsupported explicit mods are not silently invented or lost', async () => {
  const raw = await fsPromises.readFile(new URL('./fixtures/druidic-focus-ru.txt', import.meta.url), 'utf8');
  const odd = '+19% к выдуманной силе';
  const { item, unknown } = parse(raw.replace('Волшебный', 'Редкий').replace('Друидский фокус мага', 'Око бури\nДруидский фокус') + odd);

  assert.equal(item.rarity, 'rare');
  assert.equal(item.base.name, 'Druidic Focus');
  assert.deepEqual(unknown, [odd]);
  assert.equal(item.mods.length, 2);
  assert.equal(typeof parseItem(data, 'Несуществующая основа'), 'string');
});
