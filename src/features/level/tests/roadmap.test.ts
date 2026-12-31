import { experience, hoursAtRate, measured, milestones, nextDeathCost, readyForMore, remaining, tiers } from '../roadmap.ts';
import { need, totals } from '../level-100.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const start = { level: 95, filled: 0 };
const end = { level: 100, filled: 0 };

test('roadmap milestones cover exactly 95 to 100 using PoE2DB totals', () => {
  assert.deepEqual(milestones.map(stage => [stage.from, stage.to]), [[95, 97], [97, 99], [99, 100]]);
  assert.equal(remaining(start), 1_374_217_543);
  assert.equal(remaining({ level: 99, filled: 0 }), 317_515_914);
  assert.equal(experience(end), totals[99]);
  assert.equal(remaining(end), 0);
  const sum = milestones.reduce((total, stage) => total + remaining({ level: stage.from, filled: 0 }, stage.to), 0);
  assert.equal(sum, remaining(start));
});

test('measuring a batch crossing a level converts actual XP to net XP per hour', () => {
  const sample = { before: { level: 97, filled: 90 }, after: { level: 98, filled: 10 }, minutes: 30, maps: 5, deaths: 1 };
  const result = measured(sample)!;
  const expected = need(97) * 0.1 + need(98) * 0.1;
  assert.ok(Math.abs(result.net - expected) < 1e-5);
  assert.equal(result.rate, result.net * 2);
  assert.equal(result.mapRate, result.net / 5);
  assert.deepEqual(result, measured({ ...sample, deaths: 0 }));
  assert.equal(readyForMore(sample, result), false);
});

test('losing XP yields no finite ETA; completed goals do not need a rate', () => {
  const sample = { before: { level: 99, filled: 50 }, after: { level: 99, filled: 40 }, minutes: 20, maps: 3, deaths: 2 };
  const result = measured(sample)!;
  assert.ok(result.net < 0);
  assert.ok(result.rate < 0);
  assert.equal(hoursAtRate(sample.after, result.rate), Infinity);
  assert.equal(hoursAtRate(sample.after, 0), Infinity);
  assert.equal(hoursAtRate(end, 0), 0);
  assert.equal(hoursAtRate(start, remaining(start)), 1);
  assert.equal(measured({ ...sample, minutes: 0 }), undefined);
  assert.equal(measured({ ...sample, after: { level: 98, filled: 90 } }), undefined);
  assert.equal(measured({ ...sample, after: { level: 99, filled: 100 } }), undefined);
  assert.equal(measured({ ...sample, maps: -1 }), undefined);
});

test('death loss respects the current XP bar floor and active Amelioration', () => {
  assert.equal(nextDeathCost({ level: 99, filled: 0 }, false), 0);
  const point = { level: 99, filled: 50 };
  assert.equal(nextDeathCost(point, false), need(99) * 0.1);
  assert.equal(nextDeathCost(point, true), need(99) * 0.025);
  assert.equal(nextDeathCost({ level: 99, filled: 1 }, false), need(99) * 0.01);
  assert.equal(nextDeathCost(end, false), 0);
});

test('the 10-map gate is a conservative recommendation, not an XP modifier', () => {
  const sample = { before: start, after: { level: 95, filled: 5 }, minutes: 40, maps: 10, deaths: 0 };
  assert.equal(readyForMore(sample), true);
  assert.equal(readyForMore({ ...sample, maps: 9 }), false);
  assert.equal(readyForMore({ ...sample, deaths: 1 }), false);
  assert.equal(readyForMore({ ...sample, after: start }), false);
  assert.deepEqual(tiers.map(tier => tier.id), ['casual', 'sturdy', 'hard']);
  assert.ok(tiers.every(tier => tier.checkpoints.length === 3 && tier.links.length > 0));
});
