import type { Item } from '../sim/item.ts';

import { apply, choose, craftData, modText, parseItem, possible, reveal } from '../sim/index.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const source = await fsPromises.readFile(new URL('../fixtures/gale-barrier.txt', import.meta.url), 'utf8');
const echoes = 'Omen of Abyssal Echoes';
const light = 'Omen of Light';
const dextral = 'Omen of Dextral Annulment';
const essence = 'Essence of the Abyss';
const bone = 'Preserved Rib';
const ordinaryCrit = 'CriticalStrikeMultiplier';

// Controlled draws exercise specific possible paths, not drop rates or guaranteed crafts.
const dice = (value: number) => () => value;
const itemOf = () => {
  const result = parseItem(craftData, source);
  assert.ok(typeof result !== 'string');
  assert.deepEqual(result.unknown, []);

  return result.item;
};

function refuse(item: Item, currency: string, omens: string[]) {
  const snapshot = structuredClone(item);
  const selected = [...omens];
  const attempt = apply(craftData, item, currency, omens, () => assert.fail(currency + ': rejection must not roll'));
  assert.equal(attempt.ok, false, currency);
  assert.deepEqual(attempt.used, []);
  assert.deepEqual(attempt.item, snapshot);
  assert.deepEqual(item, snapshot);
  assert.deepEqual(omens, selected);
}

function cast(item: Item, currency: string, omens: string[] = [], draw = .55, consumed: string[] = omens) {
  const snapshot = structuredClone(item);
  const attempt = apply(craftData, item, currency, omens, dice(draw));
  assert.ok(attempt.ok, currency + ': ' + attempt.message);
  assert.deepEqual(attempt.used, consumed);
  assert.deepEqual(item, snapshot);
  assert.equal(attempt.item.base.name, 'Voodoo Focus');
  assert.equal(attempt.item.level, 33);
  assert.equal(attempt.item.rarity, 'rare');

  for (const side of ['p', 's'])
    assert.ok(attempt.item.mods.filter(mod => mod.affix === side).length <= 3);

  if (snapshot.mods.some(mod => mod.fractured))
    assert.deepEqual(attempt.item.mods.filter(mod => mod.fractured), snapshot.mods.filter(mod => mod.fractured));

  return attempt.item;
}

void test('Gale Barrier: a real trade paste branches instead of promising an impossible Essence → Ancient Rib route', () => {
  const imported = itemOf();
  const before = structuredClone(imported);
  assert.equal(imported.mods.length, 6);
  assert.equal(imported.mods.flatMap(mod => modText(imported, mod).split('\n')).length, 7);
  assert.equal(imported.mods.filter(mod => mod.desecrated).length, 1);
  assert.equal(imported.mods.filter(mod => mod.crafted).length, 1);
  const fractured = cast(imported, 'Fracturing Orb');
  const fixed = fractured.mods.find(mod => mod.fractured);
  assert.equal(fixed?.group, ordinaryCrit);
  refuse(fractured, 'Fracturing Orb', []);
  refuse(fractured, essence, ['Omen of Dextral Crystallisation']); // crafted alloy occupies the slot
  refuse(fractured, bone, [echoes]); // imported Curse Magnitudes is already Desecrated

  const noCurse = cast(fractured, 'Orb of Annulment', [light]);
  assert.equal(noCurse.mods.length, 5);
  assert.equal(noCurse.mods.some(mod => mod.desecrated), false);
  refuse(noCurse, 'Ancient Rib', [echoes]); // ilvl 33, even with room and no desecration
  refuse(noCurse, essence, []); // removing the curse did not remove the crafted alloy

  // This draw removes the alloy; a dextral annul alone does NOT guarantee it.
  const noAlloy = cast(noCurse, 'Orb of Annulment', [dextral], .99);
  assert.equal(noAlloy.mods.length, 4);
  assert.equal(noAlloy.mods.some(mod => mod.crafted && mod.group === 'IncreasedCastSpeed'), false);
  const marked = cast(noAlloy, essence);
  const mark = marked.mods.find(mod => mod.group === essence);
  assert.ok(mark);
  refuse(marked, 'Ancient Rib', [echoes]);

  const hidden = cast(marked, bone, [echoes], .5, []); // Echoes is reserved for a second draw
  assert.equal(hidden.mods.length, marked.mods.length);
  const sealed = hidden.mods.find(mod => mod.hidden && mod.desecrated);
  assert.ok(sealed?.markReplacement);
  assert.equal(sealed.affix, mark.affix);
  assert.equal(hidden.mods.some(mod => mod.group === essence), false);
  assert.ok(possible(craftData, hidden).every(entry => entry.share === undefined));
  refuse(hidden, 'Chaos Orb', ['Omen of Whittling']);

  const first = reveal(craftData, hidden, [echoes], dice(.4));
  assert.ok(first.ok);
  assert.deepEqual(first.used, []);
  const second = reveal(craftData, first.item, [echoes], dice(.7));
  assert.ok(second.ok);
  assert.deepEqual(second.used, [echoes]);
  const denied = reveal(craftData, second.item, [echoes], dice(.9));
  assert.equal(denied.ok, false);
  assert.deepEqual(denied.used, []);
  const chosen = choose(second.item, 0);
  assert.equal(chosen.mods.filter(mod => mod.desecrated).length, 1);
  assert.ok(!chosen.mods.some(mod => mod.hidden));
  assert.equal(chosen.mods.length, 4);
  assert.deepEqual(chosen.mods.filter(mod => mod.fractured), [fixed]);
  assert.deepEqual(imported, before);
});

void test('repeatable seeded crafts preserve the fractured mod and affix limits across different outcomes', () => {
  const imported = itemOf();
  const initial = structuredClone(imported);
  function run(seed: number) {
    let state = seed;
    const rng = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    const first = apply(craftData, imported, 'Fracturing Orb', [], rng);
    assert.ok(first.ok);
    const locked = first.item.mods.filter(mod => mod.fractured);
    assert.equal(locked.length, 1);
    let current = first.item;

    for (const action of ['Chaos Orb', 'Orb of Annulment', 'Exalted Orb']) {
      const before = structuredClone(current);
      const next = apply(craftData, current, action, [], rng);
      assert.ok(next.ok, action + ': ' + next.message);
      assert.deepEqual(current, before);
      current = next.item;
      assert.deepEqual(current.mods.filter(mod => mod.fractured), locked);

      for (const side of ['p', 's'])
        assert.ok(current.mods.filter(mod => mod.affix === side).length <= 3);
    }

    return current.mods;
  }

  const outcomes = new Set<string>();

  for (let seed = 1; seed <= 32; seed++) {
    const first = run(seed * 65537);
    assert.deepEqual(run(seed * 65537), first);
    outcomes.add(JSON.stringify(first));
  }

  assert.ok(outcomes.size > 1);
  assert.deepEqual(imported, initial);
});
