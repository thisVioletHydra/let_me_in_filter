import type { FilterDocument } from '../core/studio.ts';

import { newBaseRule, saveBaseRules, withBaseRules } from '../../studio/base-rules.ts';
import { parseFilter, writeFilter } from '../core/studio.ts';
import { validateFilter } from '../validation/validate.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const published = async (): Promise<FilterDocument> => parseFilter(await fsPromises.readFile('pages-data/let_me_in.filter', 'utf8'));
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { setItem: () => undefined, getItem: () => null } });

await test('leaves the filter alone until a rule is added', async () => {
  const draft = await published();
  assert.equal(withBaseRules(draft), draft);
});

await test('adds valid rules above the general equipment hiding', async () => {
  saveBaseRules([
    { ...newBaseRule(1), classes: ['Boots'], maxLevel: 90, quality: 5, sockets: 1, clean: true },
    { ...newBaseRule(2), action: 'Hide' },
    { ...newBaseRule(3), enabled: false },
  ]);
  const draft = await published();
  const result = withBaseRules(draft);
  const output = writeFilter(result);
  assert.equal(validateFilter(output), undefined);
  assert.equal(result.rules.length, draft.rules.length + 3);
  assert.match(output, /Show # Loot Studio my bases\nRarity Normal Magic Rare\nClass == "Boots"\nItemLevel >= 82\nItemLevel <= 90\nQuality >= 5\nSockets >= 1\nCorrupted False/u);
  assert.equal(writeFilter(withBaseRules(result)), output);
});
