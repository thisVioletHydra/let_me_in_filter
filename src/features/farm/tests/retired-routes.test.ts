import { retiredFarmRoutes, viewPath } from '#shared/catalog/catalog-route.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import strategies from '../data/farm-strategies.json' with { type: 'json' };
import notes from '../data/farm-notes.json' with { type: 'json' };

test('retired farm routes lead to surviving stable route IDs or the overview', () => {
  const valid = new Set(strategies.flatMap(mechanic => mechanic.guides.map(guide => mechanic.id + '/' + guide.routeId)));

  for (const [old, target] of Object.entries(retiredFarmRoutes)) {
    assert.ok(!valid.has(old), old);
    assert.ok(target === '' || valid.has(target), target);
    assert.equal(viewPath('Стратегии фарма', old), target ? '/farm/' + target : '/farm');
  }

  assert.equal(valid.size, strategies.reduce((count, mechanic) => count + mechanic.guides.length, 0));
  assert.ok(notes.every(note => !strategies.some(mechanic => mechanic.id === note.id)));
});
