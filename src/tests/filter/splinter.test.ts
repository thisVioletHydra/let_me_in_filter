import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

import { conditions, parseFilter } from '../../filter/core/studio.ts';

const published = await fsPromises.readFile(new URL('../../../pages-data/let_me_in.filter', import.meta.url), 'utf8');

for (const name of ['Breach Splinter', 'Simulacrum Splinter']) {
  void test(`a stack of three: ${name} is shown in every area`, () => {
    const first = parseFilter(published).rules.find((rule) => conditions(rule).some((line) => line.includes(`"${name}"`)));
    assert.ok(first);
    assert.match(first.header, /^Show/u);
    assert.deepEqual(conditions(first), [`BaseType == "${name}"`, 'StackSize >= 3']);
  });
}
