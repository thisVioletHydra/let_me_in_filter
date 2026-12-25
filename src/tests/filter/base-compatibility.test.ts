import { acceptsExactBase } from '../../filter/core/base-compatibility.ts';
import { parseFilter, tags } from '../../filter/core/studio.ts';
import { renderFilter } from '../../filter/render/render.ts';
import { checkFilter } from '../../filter/validation/validate.ts';

import assert from 'node:assert/strict';
import test from 'node:test';
import fsPromises from 'node:fs/promises';

await test('rejects unsupported exact trade names and keeps neighbouring bases', () => {
  const issues = checkFilter('Show\nBaseType == "Crimson Silver" "Raw Bloodstone"\nShow\nBaseType == "Crimson Leather"');
  assert.deepEqual(issues.map((issue) => issue.line), [2, 4]);
  assert.equal(issues[0].severity, 'error');
  assert.equal(issues[0].line, 2);
  const { filter: rendered, items } = renderFilter({
    league: 'Test',
    fetchedAt: '2026-12-16T00:00:00.000Z',
    referenceCurrency: 'chaos',
    quotes: [
      { name: 'Crimson Silver', category: 'Forgemarks', divines: 0.07609 },
      { name: 'Crimson Leather', category: 'Forgemarks', divines: 0.001 },
      { name: 'New unverified trade name', category: 'Forgemarks', divines: 5 },
      { name: 'Raw Bloodstone', category: 'Forgemarks', divines: 0.122 },
    ],
  }, '');
  assert.equal(items, 1);
  assert.doesNotMatch(rendered, /Crimson|unverified/u);
  assert.match(rendered, /"Raw Bloodstone"/u);
  assert.deepEqual(checkFilter(rendered), []);
});

await test('audit the complete published filter and fallback, including every Forgemarks rule', async () => {
  for (const path of ['../../filter/data/originFilter.filter', '../../../pages-data/let_me_in.filter']) {
    const source = await fsPromises.readFile(new URL(path, import.meta.url), 'utf8');
    assert.deepEqual(checkFilter(source), []);
    const forgeRules = parseFilter(source).rules.filter((rule) => rule.header.includes('Forgemarks'));
    assert.ok(forgeRules.length > 0);

    for (const rule of forgeRules) {
      const names = tags(rule, 'BaseType');
      assert.ok(names.length > 0);

      for (const name of names)
        assert.ok(acceptsExactBase(name, 'Forgemarks'), name);
    }
  }
});
