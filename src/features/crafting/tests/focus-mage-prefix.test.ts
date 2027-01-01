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
const modeledWeights = (options: ReturnType<typeof pool>) => options.map(entry => wanted(entry) ? 500 : weightOf(craftData, focus, entry)!);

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
  const result = apply(craftData, base(65), 'Orb of Transmutation', [], () => (before + 250) / total);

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
  const values = [0, (before + 250) / total];
  const actual = apply(craftData, rare, 'Chaos Orb', [], () => values.shift() ?? .5);
  assert.ok(actual.ok);
  assert.ok(actual.item.mods.some(wanted));
});

void test('provisional weight is exactly 500, on eligible focus modifier only', () => {
  const eligible = pool(craftData, magic(65), 'p');
  const mage = eligible.find(wanted)!;
  const other = eligible.find(entry => !wanted(entry) && weightOf(craftData, focus, entry) === 1000)!;
  const roll = (at: number) => pickWeighted(craftData, focus, [mage, other], () => at);
  assert.equal(roll(.32), mage);
  assert.equal(roll(.34), other, 'estimated weight must remain a random roll, not a guarantee');
  assert.equal(pickWeighted(craftData, focus, [other, mage], () => .66), other);
  assert.equal(pickWeighted(craftData, focus, [other, mage], () => .67), mage);
  const unrelated = eligible.find(entry => !wanted(entry) && weightOf(craftData, focus, entry) === 1);
  if (unrelated) {
    assert.equal(pickWeighted(craftData, focus, [unrelated, other], () => .002), other, 'unrelated placeholders must not be upgraded by this estimate');
  }
});

void test('published odds include an approximate Mage estimate and preserve eligibility', () => {
  const rows = shares(craftData.mods, craftWeights, focus, 65);
  const mod = rows?.find(wanted);
  assert.ok(mod);
  assert.equal(mod.affix, 'p');
  const prefix = pool(craftData, magic(65), 'p');
  const total = modeledWeights(prefix).reduce((sum, weight) => sum + weight, 0);
  assert.ok(mod.share === 500 / total || !Number.isFinite(mod.share), 'model percentage must use the estimated weight, or be withheld where pool uncertainty prevents it');
  assert.ok(!shares(craftData.mods, craftWeights, focus, 32)?.some(wanted));
});
