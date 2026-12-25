import assert from 'node:assert/strict';
import test from 'node:test';
import { researchOf } from '../../components/farm/research.ts';
import research from '../../data/farm-research.json' with { type: 'json' };
import strategies from '../../data/farm-strategies.json' with { type: 'json' };

test('every route has its research recorded under its own title', () => {
  const routes = strategies.flatMap(mechanic => mechanic.guides.map(guide => mechanic.id + '/' + guide.title));

  assert.deepEqual(Object.keys(research).sort(), routes.sort());

  for (const route of routes) assert.ok(researchOf(route).percent > 0, route);
  assert.equal(researchOf('none').percent, 0);
});
