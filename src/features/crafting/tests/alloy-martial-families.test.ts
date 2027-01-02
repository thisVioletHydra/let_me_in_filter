import { apply, contractRefusal, craftData, newItem, pool } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const data = craftData;
const alloy = 'Transcendent Alloy';
const categories = ['Strength', 'Dexterity', 'Intelligence'];
const base = data.bases.find(base => base.name === 'Felled Greatclub')!;
const fresh = () => ({ ...newItem(base, 82), rarity: 'rare' as const });

void test('martial Transcendent Alloy occupies all three attribute families from the 1.0.1.1 family matrix', () => {
  for (const group of categories) {
    const item = fresh();
    item.mods.push({ affix: 's', group, text: '+(1-2) to ' + group, rolls: [2], level: 0, tags: [], fractured: true });
    assert.ok(contractRefusal(data, item, alloy));
    const result = apply(data, item, alloy, [], () => assert.fail('blocked alloy must not roll'));
    assert.equal(result.ok, false);
    assert.deepEqual(result.item, item);
    assert.deepEqual(result.used, []);
  }

  const item = fresh();
  const precursor = pool(data, item).find(mod => !categories.includes(mod.group))!;
  item.mods.push({ ...precursor, rolls: [] });
  const result = apply(data, item, alloy, [], () => 0);
  assert.ok(result.ok, result.message);
  assert.equal(result.item.mods[0]?.affix, 's');
  assert.ok(pool(data, item).some(mod => categories.includes(mod.group)));
  assert.ok(pool(data, result.item).every(mod => !categories.includes(mod.group)));
});
