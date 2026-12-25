import { plans } from '../../studio/guides/temple-plans.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import strategies from '../../data/farm-strategies.json' with { type: 'json' };

test('each Vaal guide has three static layouts with an entrance', () => {
  const vaal = strategies.find(item => item.id === 'vaal');
  assert.ok(vaal);
  assert.deepEqual(vaal.guides.map(item => 'routeId' in item ? item.routeId : undefined), [1, 3, 5, 6]);
  assert.deepEqual([...plans.keys()], vaal.guides.map(item => item.plan));

  for (const guide of vaal.guides) {
    const phases = plans.get(guide.plan);
    assert.ok(phases, guide.title);
    assert.equal(phases.length, 3);

    for (const { rows, title } of phases) {
      assert.ok(rows.length <= 9, title);
      assert.ok(rows.every(row => /^[.+AGFHKMPQRTVWX]{9}$/.test(row)), title);
      assert.notEqual(rows.at(-1)?.[4], '.', title);
    }
  }
});
