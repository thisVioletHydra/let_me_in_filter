import { effectiveWeightOf, focusSpellEstimate } from '../sim/weights.ts';
import { apply, craftData, craftWeights, newItem, pickWeighted, pool, shares, weightKey, weightOf } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

// GGG 1.0: focus +1 spell gems is a prefix.
// https://pathofexile2.com/community/post/683/comment/1831
// PoE2DB Foci: Mage's, ilvl 33, listed weight 1.
// https://poe2db.tw/us/Foci
const focus = craftData.bases.find(entry => entry.name === 'Voodoo Focus')!;
const target = '+1 to Level of all Spell Skills';
const base = (level: number) => newItem(focus, level, () => .5);
const magic = (level: number) => ({ ...base(level), rarity: 'magic' as const });
const wanted = (mod: { text: string }) => mod.text === target;
const spellDamage = new Map([[1, 1000], [12, 1000], [25, 1000], [40, 600], [55, 400]]);
const modeledWeights = (options: ReturnType<typeof pool>) => options.map(entry => wanted(entry) ? 250 : entry.group === 'WeaponCasterDamagePrefix' ? spellDamage.get(entry.level)! : weightOf(craftData, focus, entry)!);

void test('1.0 Mage prefix has nonzero ordinary roll weight on a level-65 Voodoo Focus', () => {
  const item = magic(65);
  const options = pool(craftData, item);
  const mod = options.find(wanted);
  assert.ok(mod);
  assert.equal(mod.affix, 'p');
  assert.equal(mod.level, 33);
  assert.equal(craftWeights.pages.Foci[weightKey(mod.affix, mod.group, mod.level, mod.text) as keyof typeof craftWeights.pages.Foci], 1);
  assert.ok(!pool(craftData, magic(32)).some(wanted));
  assert.ok(!pool(craftData, item, undefined, 35).some(wanted));
  assert.ok(!pool(craftData, item, undefined, 44).some(wanted));
  assert.ok(!pool(craftData, item, undefined, 50).some(wanted));
  assert.ok(options.every(entry => weightOf(craftData, focus, entry) !== undefined));
  const weights = modeledWeights(options);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const index = options.indexOf(mod);
  const before = weights.slice(0, index).reduce((sum, weight) => sum + weight, 0);
  const result = apply(craftData, base(65), 'Orb of Transmutation', [], () => (before + 125) / total);

  assert.ok(result.ok);
  assert.ok(result.item.mods.some(wanted), 'The exact positive interval must roll Mage');
  assert.ok(result.item.mods.length === 1, 'A successful roll still adds only one modifier');
});

void test('ordinary Chaos refuses magic without changing it, while rare Chaos can reach the Mage interval', () => {
  const current = apply(craftData, base(65), 'Orb of Transmutation', [], () => 0).item;
  const result = apply(craftData, current, 'Chaos Orb');
  assert.equal(result.ok, false);
  assert.deepEqual(result.item, current);
  assert.deepEqual(result.used, []);
  const rare = { ...current, rarity: 'rare' as const };
  const options = pool(craftData, { ...rare, mods: [] });
  const weights = modeledWeights(options);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const before = weights.slice(0, options.findIndex(wanted)).reduce((sum, weight) => sum + weight, 0);
  const values = [0, (before + 125) / total];
  const actual = apply(craftData, rare, 'Chaos Orb', [], () => values.shift() ?? .5);
  assert.ok(actual.ok);
  assert.ok(actual.item.mods.some(wanted));
});

void test('provisional weight is exactly 250, on eligible focus modifier only', () => {
  const eligible = pool(craftData, magic(65), 'p');
  const mage = eligible.find(wanted)!;
  const other = eligible.find(entry => !wanted(entry) && weightOf(craftData, focus, entry) === 1000)!;
  const roll = (at: number) => pickWeighted(craftData, focus, [mage, other], () => at);
  assert.equal(roll(.19), mage);
  assert.equal(roll(.21), other, 'estimated weight must remain a random roll, not a guarantee');
  assert.equal(pickWeighted(craftData, focus, [other, mage], () => .79), other);
  assert.equal(pickWeighted(craftData, focus, [other, mage], () => .81), mage);
  const wand = craftData.bases.find(entry => entry.cls === 'Wand')!;
  const unrelated = pool(craftData, { ...newItem(wand, 82), rarity: 'magic' }, 'p').find(mod => weightOf(craftData, wand, mod) === 1);

  assert.ok(unrelated, 'wand retains its own unverified placeholder');
  assert.equal(effectiveWeightOf(craftData, wand, unrelated), 1);
  assert.equal(effectiveWeightOf(craftData, focus, { ...mage, abyss: true }), 1, 'same text from another source must not inherit the natural estimate');
});

void test('published odds include an approximate Mage estimate and preserve eligibility', () => {
  const rows = shares(craftData.mods, craftWeights, focus, 65);
  const mod = rows?.find(wanted);
  assert.ok(mod);
  assert.equal(mod.affix, 'p');
  const prefix = pool(craftData, magic(65), 'p');
  const total = modeledWeights(prefix).reduce((sum, weight) => sum + weight, 0);
  assert.ok(mod.share === 250 / total || !Number.isFinite(mod.share), 'model percentage must use the estimated weight, or be withheld where pool uncertainty prevents it');
  assert.ok(!shares(craftData.mods, craftWeights, focus, 32)?.some(wanted));
});

void test('Focus estimates retain raw provenance and reproduce the beta screenshot roll totals', () => {
  const level = 100;
  const prefixes = pool(craftData, magic(level), 'p');
  const suffixes = pool(craftData, magic(level), 's');

  assert.equal(focusSpellEstimate.weight, 250);
  assert.equal(focusSpellEstimate.low, 100);
  assert.equal(focusSpellEstimate.high, 1000);
  assert.match(focusSpellEstimate.patch, /^1\.0\.1/u);
  assert.match(focusSpellEstimate.checked, /^2027-01-01$/u);
  assert.match(focusSpellEstimate.source, /craftofexile/iu);

  for (const [minimum, weight] of spellDamage) {
    const mod = prefixes.find(entry => entry.group === 'WeaponCasterDamagePrefix' && entry.level === minimum);

    assert.ok(mod);
    assert.equal(weightOf(craftData, focus, mod), 1, 'raw PoE2DB eligibility value is still 1');
    assert.equal(effectiveWeightOf(craftData, focus, mod), weight);
    assert.ok(!pool(craftData, magic(minimum - 1), 'p').some(entry => entry.group === mod.group && entry.level === minimum));
  }

  const mage = prefixes.find(wanted)!;

  assert.equal(weightOf(craftData, focus, mage), 1);
  const total = (list: ReturnType<typeof pool>) => list.reduce((sum, mod) => sum + effectiveWeightOf(craftData, focus, mod)!, 0);

  assert.equal(total(prefixes), 38250);
  assert.equal(total(suffixes), 59500);
  const rows = shares(craftData.mods, craftWeights, focus, level);
  const row = rows?.find(wanted);

  assert.ok(row);
  assert.ok(row.conditional, 'estimated probabilities remain conditional rather than official');
  assert.equal(row.share, 250 / 38250);
  assert.equal((row.share * 100).toFixed(3), '0.654');
  assert.equal((250 / (38250 + 59500) * 100).toFixed(3), '0.256');
});
