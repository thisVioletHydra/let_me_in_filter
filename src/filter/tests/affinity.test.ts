import assert from 'node:assert/strict';
import test from 'node:test';
import { pools, readJewel } from '../../studio/affinity.ts';

const sample = "Rarity: Unique\nPale Sovereign's Demand\nDiamond\nJewel\nItem Level: 82\nGrants Lesser Leadership Affinity\nGrants Moderate Subdual Affinity";

test('reads the two-line jewel and optional greater affinity', () => {
  assert.deepEqual(readJewel(sample).names, ['Lesser Leadership Affinity', 'Moderate Subdual Affinity', '']);
  assert.equal(readJewel(sample + '\nGrants Greater Leadership Affinity').names?.[2], 'Greater Leadership Affinity');
  assert.ok(readJewel(sample + '\nGrants Lesser Impact Affinity').error);
  assert.ok(readJewel(sample + '\nGrants Greater Unknown Affinity').error);
  assert.ok(readJewel('Grip of Kulemak').error);
});

test('all affinity thresholds have descriptions', () => {
  assert.deepEqual(pools.map(pool => pool.length), [19, 59, 19]);
  for (const [index, pool] of pools.entries()) {
    for (const item of pool) {
      assert.equal(item.effects.length, 3 + index * 2);
      assert.ok(item.effects.every(effect => /[а-я]/iu.test(effect)));
    }
  }
});
