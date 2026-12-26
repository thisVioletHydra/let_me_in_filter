import { waystoneRegex } from '../../studio/guides/waystone-regex.ts';

import data from '../../data/waystone-mods.json' with { type: 'json' };
import assert from 'node:assert/strict';
import test from 'node:test';

test('waystone patterns catch only their own lines, never the reward lines', () => {
  for (const language of ['EN', 'RU'] as const) {

    const all = [...data.mods.flatMap(mod => mod.lines[language]), ...data.rewards[language]];
    for (const mod of data.mods) {
      const pattern = new RegExp(mod.search[language], 'iu');
      assert.deepEqual(all.filter(line => pattern.test(line)), mod.lines[language], `${mod.id} ${language}`);
    }
  }
});

test('the default selection is one negated group that fits the search field', () => {
  for (const language of ['EN', 'RU'] as const) {
    const query = waystoneRegex(new Set(data.default), language);
    assert.match(query, /^"![^"]+"$/u);
    assert.ok(query.length <= 250);
  }

  assert.equal(waystoneRegex(new Set(), 'EN'), '');
});
