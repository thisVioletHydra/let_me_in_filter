import { renderFilter } from './render.ts';
import { checkFilter } from './validate.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

await test('rejects unsupported exact trade names and keeps neighbouring bases', () => {
  const issues = checkFilter('Show\nBaseType == "Crimson Silver" "Raw Bloodstone"');
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, 'error');
  assert.equal(issues[0].line, 2);
  const { filter: rendered, items } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00.000Z',
    referenceCurrency: 'chaos',
    quotes: [
      { name: 'Crimson Silver', category: 'Forgemarks', divines: 0.07609 },
      { name: 'Raw Bloodstone', category: 'Forgemarks', divines: 0.122 },
    ],
  }, '');
  assert.equal(items, 1);
  assert.doesNotMatch(rendered, /Crimson Silver/u);
  assert.match(rendered, /"Raw Bloodstone"/u);
  assert.deepEqual(checkFilter(rendered), []);
});
