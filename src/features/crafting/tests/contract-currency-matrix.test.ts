import type { Item } from '../sim/item.ts';

import { contractRefusal, craftContracts } from '../sim/craft-contracts.ts';
import { apply, boneShelf, craftData, newItem, shelf } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

// The expectations below deliberately do not come from the registry or from the graph.
// Adding a guarded id without an independent success/refusal case fails the set equality.
const d = craftData;
const fixtureRandom = () => .37;
const base = (name = 'Voodoo Focus', level = 82) => newItem(d.bases.find(it => it.name === name)!, level, fixtureRandom);
function step(item: Item, currency: string): Item {
  const result = apply(d, item, currency, [], fixtureRandom);
  assert.ok(result.ok, currency + ': ' + result.message);

  return result.item;
}

const white = base();
const magic = step(white, 'Orb of Transmutation');
const rare = step(magic, 'Regal Orb');
const four = step(white, 'Orb of Alchemy');

type Case = { ok: Item, no: Item, result: (item: Item) => void, bone?: boolean };
const cases = new Map<string, Case>();
const orbFamilies = [
  ['Orb of Transmutation', white, 'magic', 1, magic],
  ['Orb of Augmentation', magic, 'magic', 2, white],
  ['Regal Orb', magic, 'rare', 2, white],
  ['Exalted Orb', rare, 'rare', 3, magic],
  ['Chaos Orb', rare, 'rare', 2, magic],
] as const;

for (const [family, ok, rarity, count, invalidRarity] of orbFamilies) {
  for (const [tier, low] of [['', 0], ['Greater ', family === 'Orb of Transmutation' || family === 'Orb of Augmentation' ? 43 : 34], ['Perfect ', family === 'Orb of Transmutation' || family === 'Orb of Augmentation' ? 69 : 49]] as const) {
    const currency = tier + family;
    cases.set(currency, { ok, no: tier ? { ...ok, level: low } : invalidRarity, result: (item) => {
      assert.equal(item.rarity, rarity);
      assert.equal(item.mods.length, count);
      assert.ok(item.mods.some(mod => mod.origin?.includes(currency)), 'a fresh affix records the actual action');
    } });
  }
}

cases.set('Orb of Alchemy', { ok: white, no: rare, result: (item) => {
  assert.equal(item.rarity, 'rare');
  assert.equal(item.mods.length, 4);
} });
cases.set('Orb of Annulment', { ok: four, no: base(), result: (item) => {
  assert.equal(item.mods.length, 3);
  assert.ok(item.mods.every(mod => four.mods.some(initial => initial.group === mod.group)));
} });
cases.set('Fracturing Orb', { ok: four, no: rare, result: (item) => {
  assert.equal(item.mods.length, 4);
  assert.equal(item.mods.filter(mod => mod.fractured).length, 1);
} });

for (const [kind, name] of [['Jawbone', 'Wooden Club'], ['Rib', 'Voodoo Focus'], ['Collarbone', 'Iron Ring']])
  for (const age of ['Gnawed', 'Preserved', 'Ancient']) {
    const ok = step(base(name, 50), 'Orb of Alchemy');
    const no = age === 'Ancient' ? { ...ok, level: 39 } : age === 'Gnawed' ? { ...ok, level: 65 } : { ...ok, rarity: 'magic' as const, mods: ok.mods.slice(0, 1) };
    cases.set(age + ' ' + kind, { ok, no, bone: true, result: (item) => {
      assert.ok(item.mods.some(mod => mod.hidden && mod.desecrated));
      assert.equal(item.rarity, 'rare');
    } });
  }

void test('all guarded currency IDs must have a separate behavior case, not just metadata', () => {
  const actual = craftContracts.filter(it => it.status === 'guarded').map(it => it.id).sort();
  assert.deepEqual(actual, [...cases.keys()].sort());
});

for (const [currency, example] of cases) {
  void test('craft contract / ' + currency + ': real accepted effect, real refusal, same shelf state', () => {
    const { ok, no } = example;
    const before = structuredClone(ok);
    assert.equal(contractRefusal(d, ok, currency, []), undefined);
    const result = apply(d, ok, currency, [], fixtureRandom);
    assert.ok(result.ok, result.message);
    example.result(result.item);
    assert.deepEqual(ok, before);

    const source = structuredClone(no);
    const refusal = contractRefusal(d, no, currency, []);
    assert.ok(refusal?.ru && refusal.en, currency + ' must explain the refusal in both locales');
    const shownReason = example.bone
      ? boneShelf(no.base.cls, no, [], d).off[currency]
      : shelf(d, no.base.cls, no).find(row => row.name === 'Сферы')?.blocked?.[currency]?.ru;
    assert.equal(shownReason, refusal.ru);
    const refused = apply(d, no, currency, [], () => assert.fail('refused ' + currency + ' consumed RNG'));
    assert.equal(refused.ok, false);
    assert.deepEqual(refused.used, []);
    assert.deepEqual(refused.item, source);
    assert.deepEqual(no, source);
  });
}

void test('a free slot without eligible modifiers, a full item, and an occupied omen side refuse atomically', () => {
  const emptyPool = { ...d, mods: [] };
  const full = step(step(four, 'Exalted Orb'), 'Exalted Orb');
  const suffixes = full.mods.filter(mod => mod.affix === 's');
  assert.equal(suffixes.length, 3);
  const blockedSide = { ...full, mods: suffixes };

  for (const [data, item, omens, currency] of [
    [emptyPool, rare, [], 'Exalted Orb'],
    [d, full, [], 'Exalted Orb'],
    [d, blockedSide, ['Omen of Dextral Exaltation'], 'Exalted Orb'],
  ] as const) {
    const held = [...omens];
    const before = structuredClone(item);
    const reason = contractRefusal(data, item, currency, held);
    assert.ok(reason?.ru && reason.en);
    assert.equal(shelf(data, item.base.cls, item, held).find(row => row.name === 'Сферы')?.blocked?.[currency]?.ru, reason.ru);
    const result = apply(data, item, currency, held, () => assert.fail('invalid target advanced RNG'));
    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.deepEqual(result.item, before);
    assert.deepEqual(item, before);
    assert.deepEqual(held, omens);
  }
});

void test('reference catalogue entries never behave like a generic orb in the workshop', () => {
  for (const currency of ['Orb of Chance', "Architect's Orb", 'Perfect Flux', 'Altered Collarbone']) {
    assert.equal(craftContracts.find(row => row.id === currency)?.status, 'reference');
    const held = ['Omen of Light'];
    const source = structuredClone(rare);
    const result = apply(d, rare, currency, held, () => assert.fail(currency + ' reference consumed RNG'));
    assert.equal(result.ok, false);
    assert.deepEqual(result.used, []);
    assert.deepEqual(result.item, source);
    assert.deepEqual(rare, source);
    assert.deepEqual(held, ['Omen of Light']);
  }
});
