import { need, path, totals } from '../../studio/guides/level-100.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const run = { level: 90, filled: 0, perMap: 2, minutes: 5, deaths: 0, tablets: false, rune: false, omen: false, area: 80 };

test('the experience table matches PoE2DB', () => {
  assert.equal(totals.length, 100);
  assert.equal(need(99), 317_515_914);
  assert.ok(totals[99] - totals[89] > totals[89]);
});

test('later levels take longer, tablets shorten and deaths lengthen the way', () => {
  const plain = path(run);
  assert.equal(plain.length, 10);
  assert.ok(plain.every((step, index) => !index || step.hours > plain[index - 1].hours));
  const end = (value: typeof run) => path(value).at(-1)!.total;
  assert.ok(end({ ...run, tablets: true }) < end(run));
  assert.ok(end({ ...run, deaths: 0.25 }) > end({ ...run, deaths: 0.25, omen: true }));
  assert.equal(end({ ...run, deaths: 100 }), Infinity);
  assert.ok(end({ ...run, area: 81 }) < end(run));
  assert.ok(end({ ...run, area: 79 }) > end(run));
});
