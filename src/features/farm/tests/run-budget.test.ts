import { netPerHour } from '../run-budget.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('net per hour uses realized revenue less the full cost and all elapsed time', () => {
  assert.equal(netPerHour(8, 3, 120), 2.5);
  assert.equal(netPerHour(1, 3, 60), -2);
  assert.equal(netPerHour(0, 0, 30), 0);
});

test('incomplete or invalid inputs cannot produce a made-up profit', () => {
  for (const values of [[10, undefined, 60], [undefined, 1, 60], [10, 1, undefined], [10, 1, 0], [10, -1, 60], [Infinity, 1, 60], [10, 1, NaN]] as const)
    assert.equal(netPerHour(values[0], values[1], values[2]), undefined);
});
