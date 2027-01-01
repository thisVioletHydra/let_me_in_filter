import { pools, readJewel } from '../affinity.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const shared = "Pale Sovereign's Demand\nGrants Greater Leadership Affinity\nGrants Lesser Leadership Affinity\nGrants Moderate Leadership Affinity";

void test('import three distinct tiers sharing one tag without treating them as duplicate', () => {
  const result = readJewel(shared);
  assert.deepEqual(result.names, ['Lesser Leadership Affinity', 'Moderate Leadership Affinity', 'Greater Leadership Affinity']);
  const selected = pools.map((pool, tier) => pool.find(item => item.name === result.names?.[tier])!);
  assert.ok(selected.every(item => item.tag === 'Minion'));
  assert.deepEqual(selected.map(item => item.effects.length), [3, 5, 7]);
  assert.equal(new Set(selected.map(item => item.stat)).size, 3);
});

void test('import uses canonical tier order and does not reuse stale Greater on a two-affinity jewel', () => {
  const pair = 'Pale Sovereign’s Demand\nGrants Moderate Subdual Affinity\nGrants Lesser Leadership Affinity';
  assert.deepEqual(readJewel(pair).names, ['Lesser Leadership Affinity', 'Moderate Subdual Affinity', '']);
  assert.ok(readJewel(pair + '\nGrants Moderate Leadership Affinity').error);
});
