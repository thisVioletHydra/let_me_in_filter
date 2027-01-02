import type { Item } from '../sim/index.ts';

import { checkCraft } from '../../../../tools/poe-craft/check.ts';
import { apply, contractRefusal, craftData, make, modGroups, newItem, pool } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import audit from '../data/craft-families.json' with { type: 'json' };

// The separately sourced class matrix is a data contract, not a claim about RNG odds.
// Validate every supported class/effect with the engine, including both families of a hybrid.
void test('verified alloy matrix and all available natural conflict fixtures agree with the simulator', () => {
  const d = craftData;
  const rows = audit.effects.filter(row => row.currency.endsWith(' Alloy'));
  assert.equal(rows.length, 47);
  assert.ok(rows.every(row => row.status === 'verified'));
  let cases = 0;
  let collisions = 0;
  const noFixtures: string[] = [];

  for (const row of rows)
    for (const [cls, choices] of Object.entries(row.classes)) {
      const effect = choices[0]!;
      const base = d.bases.find(entry => entry.cls === cls)!;
      const item: Item = { ...newItem(base, 100, () => .5), rarity: 'rare' };
      const all = pool(d, item);
      const unrelated = all.find(mod => mod.affix === effect.affix && !modGroups(mod).some(group => effect.groups.includes(group)))
        ?? all.find(mod => !modGroups(mod).some(group => effect.groups.includes(group)));
      if (unrelated === null || unrelated === undefined) {
        noFixtures.push(row.currency + '/' + cls);
        continue;
      }

      item.mods.push(make(unrelated, () => .5));
      const title = row.currency + '/' + cls;
      assert.equal(contractRefusal(d, item, row.currency), undefined, title);
      const result = apply(d, item, row.currency, [], () => .5);
      assert.ok(result.ok, title + ': ' + result.message);
      assert.equal(result.item.mods.length, 1, title);
      const crafted = result.item.mods[0]!;
      assert.equal(crafted.affix, effect.affix, title);
      assert.deepEqual([...modGroups(crafted)].sort(), [...effect.groups].sort(), title);
      cases++;

      for (const expected of effect.groups) {
        const natural = all.find(mod => modGroups(mod).includes(expected));
        // A group with no natural affix on this class is not invented for the test.
        if (natural === null || natural === undefined) continue;

        const conflicting: Item = { ...item, mods: [{ ...make(natural, () => .5), fractured: true }, make(unrelated, () => .5)] };
        const before = structuredClone(conflicting);
        assert.ok(contractRefusal(d, conflicting, row.currency), title + '/' + expected);
        const blocked = apply(d, conflicting, row.currency, [], () => assert.fail(title + ' consumed RNG'));
        assert.equal(blocked.ok, false, title);
        assert.deepEqual(blocked.item, before);
        assert.deepEqual(blocked.used, []);
        assert.deepEqual(conflicting, before);
        collisions++;
      }
    }

  assert.ok(cases > 100, String(cases));
  assert.ok(collisions > 15, String(collisions));
  console.log('class/effect cases:', cases, '; existing natural family conflicts:', collisions, '; no natural fixture:', noFixtures.join(', '));
});

void test('automatic recipe checker does not approve an unresolved guaranteed modifier family', () => {
  const route = checkCraft(craftData, 'Voodoo Focus', 82, [{ use: 'Orb of Transmutation' }, { use: 'Essence of the Infinite' }, { use: 'Exalted Orb' }]);
  assert.deepEqual(route.map(step => step.verdict), ['ok', 'unsupported', 'skipped']);
  assert.match(route[1]!.reasons.join(' '), /не подтверждено/u);
});
