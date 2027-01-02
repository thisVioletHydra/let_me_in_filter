import type { Item } from '../sim/index.ts';

import { apply, contractRefusal, craftData, newItem, parseItem, pool, shelf, make, modGroups, modText } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

// Sources: PoE2DB /us/Swift_Alloy, /us/Celestial_Alloy; publicly served
// https://beta.craftofexile.com/json/poe2/1.0.1.1/data.json (modgroups.families).
// Both AlloyCastSpeedGloves1 and AlloyAttackSpeedRing1 have IncreasedCastSpeed
// AND IncreasedAttackSpeed. AlloySpellLevelManaHybrid1 has IncreasedMana ONLY.
const data = craftData;
const fresh = (name: string): Item => ({ ...newItem(data.bases.find(base => base.name === name)!, 82), rarity: 'rare' });
function seeded(name: string, group: string, exclude: string[] = []): Item {
  const item = fresh(name);
  const modifier = pool(data, item).find(entry => entry.group === group);
  assert.ok(modifier, `${group} is available on ${name}`);
  item.mods.push({ ...make(modifier, () => .5), fractured: true, origin: [] });
  const unrelated = pool(data, item).find(entry => entry.group !== group && !exclude.includes(entry.group));
  assert.ok(unrelated);
  item.mods.push(make(unrelated, () => .5));

  return item;
}

for (const [base, occupied] of [['Stocky Mitts', 'IncreasedAttackSpeed'], ['Lazuli Ring', 'IncreasedCastSpeed']]) {
  void test(`Swift Alloy refuses existing ${occupied} on ${base} without touching fracture, spend or RNG`, () => {
    const item = seeded(base!, occupied!);
    const before = structuredClone(item);
    assert.ok(contractRefusal(data, item, 'Swift Alloy'));
    const entry = shelf(data, item.base.cls, item).find(row => row.name === 'Сплавы');
    assert.ok(entry?.blocked?.['Swift Alloy'] || entry?.off?.['Swift Alloy']);
    const result = apply(data, item, 'Swift Alloy', [], () => assert.fail('blocked currency must not roll'));
    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.deepEqual(result.item, before);
    assert.deepEqual(item, before);
  });

  void test(`Swift Alloy on ${base} blocks reverse natural pool and imported/saved equivalents`, () => {
    const item = seeded(base!, occupied!);
    item.mods.shift();
    const result = apply(data, item, 'Swift Alloy', [], () => .5);
    assert.ok(result.ok, result.message);
    assert.equal(result.item.mods.length, 1);
    assert.ok(pool(data, item).some(mod => mod.group === occupied));
    assert.ok(pool(data, result.item).every(mod => mod.group !== occupied));
    const stored = structuredClone(result.item);
    stored.mods[0]!.group = 'Swift Alloy';
    assert.ok(pool(data, stored).every(mod => mod.group !== occupied), 'legacy currency-name group');
    const line = base === 'Stocky Mitts' ? '10% increased Cast Speed' : '8% increased Attack Speed';
    const parsed = parseItem(data, `Rarity: Rare\nQA item\n${base}\n--------\nItem Level: 82\n--------\n${line}`);
    assert.ok(typeof parsed !== 'string');
    assert.deepEqual(parsed.unknown, []);
    assert.ok(pool(data, parsed.item).every(mod => mod.group !== occupied), 'clipboard variant');
  });
}

void test('Celestial Alloy on a wand occupies Mana only, not the level-of-spells family', () => {
  const item = seeded('Attuned Wand', 'IncreaseSocketedGemLevel');
  const before = structuredClone(item.mods[0]);
  assert.equal(contractRefusal(data, item, 'Celestial Alloy'), undefined);
  const result = apply(data, item, 'Celestial Alloy', [], () => .5);
  assert.ok(result.ok, result.message);
  assert.deepEqual(result.item.mods.find(mod => mod.fractured), before);

  const noExisting = seeded('Attuned Wand', 'IncreasedMana');
  const original = structuredClone(noExisting);
  const refused = apply(data, noExisting, 'Celestial Alloy', [], () => assert.fail('blocked Mana must not roll'));
  assert.equal(refused.ok, false);
  assert.deepEqual(refused.item, original);
  assert.deepEqual(refused.used, []);
  assert.deepEqual(noExisting, original);
});

// The 1.0.1.1 data explicitly assigns both attribute families to the Abyss
// strength/dexterity, strength/intelligence and dexterity/intelligence pairs.
for (const [pair, first, second] of [['Strength and Dexterity', 'Strength', 'Dexterity'], ['Strength and Intelligence', 'Strength', 'Intelligence'], ['Dexterity and Intelligence', 'Dexterity', 'Intelligence']]) {
  void test(`Abyss pair ${pair} blocks both directions in the natural/reveal pool`, () => {
    const source = fresh('Lazuli Ring');
    const dual = pool(data, source, 's', 0, true).find(mod => mod.abyss && mod.text.endsWith(pair!));
    assert.ok(dual);
    const occupied = seeded('Lazuli Ring', second!, [first!]);
    assert.ok(!pool(data, occupied, 's', 0, true).some(mod => mod === dual), 'existing secondary family blocks hybrid candidate');
    source.mods.push(make(dual, () => .5));

    for (const group of [first, second])
      assert.ok(!pool(data, source, 's').some(mod => mod.group === group), `hybrid blocks ${group} in reverse`);
  });
}

// All remaining multi-family Abyss entries that are actually spawned in the
// 1.0.1.1 database (the converted quarterstaff chaos entry has no spawn).
// Exact display strings/tier/primary group disambiguate same named families;
// the group sets below are independently backed by repoe and CoE.
const verified = [
  ['ManaCostEfficiency', '(8-12)% increased Mana Cost Efficiency if you have Dodge Rolled Recently', ['ManaCostEfficiency', 'DodgeRoll']],
  ['PhysicalDamageTakenAsLightningWhileActiveBlocking', '(30-40)% of Physical damage taken as Lightning damage while Blocking\nYou take +(8-15)% of damage from Blocked Hits while Blocking', ['PhysicalDamageTakenAsLightningWhileActiveBlocking', 'BlockDamageTakenWhileActiveBlocking']],
  ['MinionDamage', 'Minions deal (55-64)% increased Damage\n(33-37)% more Spell Damage', ['MinionDamage', 'WeaponCasterDamagePrefix']],
  ['SkillLifeCost', '(15-25)% of Spell Mana Cost Converted to Life Cost\n(5-10)% increased Cost Efficiency', ['SkillLifeCost', 'SkillCostEfficiency']],
  ['LightningDamagePercentagePrefix', '(86-99)% increased Lightning Damage\n(14-23)% increased Magnitude of Shock you inflict', ['LightningDamagePercentagePrefix', 'ShockEffect']],
  ['FireDamagePercentagePrefix', '(86-99)% increased Fire Damage\n(14-23)% increased Ignite Magnitude', ['FireDamagePercentagePrefix', 'IgniteEffect']],
  ['ColdDamagePercentagePrefix', '(86-99)% increased Cold Damage\n(14-23)% increased Freeze Buildup', ['ColdDamagePercentagePrefix', 'FreezeDamageIncrease']],
  ['GrenadeDamage', '(101-121)% increased Grenade Damage\n(20-30)% increased Skill Effect Duration for Grenade Skills', ['GrenadeDamage', 'GrenadeDuration']],
  ['CompanionDamage', '(8-13)% increased Attack Speed\n(8-13)% increased Attack Speed while your Companion is in your Presence', ['CompanionDamage', 'IncreasedAttackSpeed']],
  ['CompanionAttackSpeed', '(12-18)% increased Attack Speed\nCompanions have (12-18)% increased Attack Speed', ['CompanionAttackSpeed', 'IncreasedAttackSpeed']],
] as const;

for (const [primary, text, families] of verified) {
  void test(`verified multi-family Abyss effect ${primary}: exact source identity plus both directions on actual base`, () => {
    const mod = data.mods.find(entry => entry.group === primary && entry.text === text && entry.abyss);
    assert.ok(mod, 'current data must retain the known spawned effect');
    const base = data.bases.find(candidate => (mod.spawn.find(([tag]) => candidate.tags.includes(tag))?.[1] ?? 0) > 0);
    assert.ok(base, 'actual base can receive this effect');
    const item = fresh(base.name);
    const poolBefore = pool(data, item, mod.affix, 0, true);
    assert.ok(poolBefore.includes(mod));
    const rolled = make(mod, () => .5);
    assert.deepEqual([...modGroups(rolled)].sort(), [...families].sort());
    item.mods.push(rolled);
    const remainingPool = pool(data, item, undefined, 0, true);
    assert.ok(remainingPool.every(candidate => modGroups(candidate).every(group => !(families as readonly string[]).includes(group))));

    for (const group of families) {
      const existing = poolBefore.find(candidate => candidate !== mod && candidate.group === group);
      if (existing === undefined)
        continue;

      const occupied = fresh(base.name);
      occupied.mods.push(make(existing, () => .5));
      assert.ok(!pool(data, occupied, mod.affix, 0, true).includes(mod), `${group} blocks exact hybrid`);
    }

    // A disjoint modifier must still be offered. Same first group with a different
    // single-family effect is not evidence for broad keyword-based exclusion.
    const disjoint = poolBefore.find(candidate => modGroups(candidate).every(group => !(families as readonly string[]).includes(group)));
    assert.ok(disjoint);
    assert.ok(remainingPool.includes(disjoint), 'disjoint candidate must remain available');
  });
}

void test('imported advanced Abyss and historical single-group snapshots preserve exact families', () => {
  const source = fresh('Attuned Wand');
  const hybrid = data.mods.find(entry => entry.abyss && entry.text === 'Minions deal (55-64)% increased Damage\n(33-37)% more Spell Damage');
  assert.ok(hybrid);
  const rolled = make(hybrid, () => .5);
  const parsed = parseItem(data, ['Item Class: Wands', 'Rarity: Rare', 'QA Wand', 'Attuned Wand', '--------', 'Item Level: 82', '--------', '{ Desecrated Prefix Modifier "Amanamu’s" (Tier: 1) }', modText(source, rolled)].join('\n'));
  assert.ok(typeof parsed !== 'string');
  assert.deepEqual(parsed.unknown, []);
  assert.equal(parsed.item.mods.length, 1);
  const imported = parsed.item.mods[0]!;
  assert.equal(imported.affix, 'p');
  assert.equal(imported.desecrated, true);
  assert.deepEqual([...modGroups(imported)].sort(), ['MinionDamage', 'WeaponCasterDamagePrefix']);
  assert.ok(pool(data, parsed.item).every(mod => mod.group !== 'WeaponCasterDamagePrefix'));

  // Original pre-migration Mod shape: no newly introduced group array.
  const historical = { affix: rolled.affix, group: rolled.group, text: rolled.text, ru: rolled.ru, level: rolled.level, tags: rolled.tags, rolls: rolled.rolls, desecrated: true };
  source.mods.push(historical);
  assert.ok(pool(data, source).every(mod => mod.group !== 'WeaponCasterDamagePrefix'));
});
