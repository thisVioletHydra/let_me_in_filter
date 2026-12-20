import assert from 'node:assert/strict';
import test from 'node:test';
import strategies from '../../data/farm-strategies.json' with { type: 'json' };
import { plans } from '../../studio/temple-plans.ts';

test('each Vaal guide has three static layouts with an entrance', () => {
  const vaal = strategies.find(item => item.id === 'vaal');
  assert.ok(vaal);
  for (const guide of vaal.guides) {
    const phases = plans.get(guide.plan);
    assert.ok(phases, guide.title);
    assert.equal(phases.length, 3);
    for (const { rows, title } of phases) {
      assert.ok(rows.length <= 9, title);
      assert.ok(rows.every(row => /^[.+AGFHKMPQRSTVWX]{9}$/.test(row)), title);
      assert.notEqual(rows.at(-1)?.[4], '.', title);
    }
  }
});
