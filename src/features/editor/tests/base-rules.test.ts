import type { FilterDocument } from '../../../filter/core/studio.ts';

import { newBaseRule, previewRules, saveBaseRules, withBaseRules } from '../../../shared/studio/base-rules.ts';
import { previewDrop } from '../../../shared/studio/drop-preview.ts';
import { parseFilter, writeFilter } from '../../../filter/core/studio.ts';
import { validateFilter } from '../../../filter/validation/validate.ts';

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

await test('the drop preview follows personal rules', async () => {
  const draft = await published();
  const boots = { base: 'Rough Greaves', itemClass: 'Boots', rarity: 'Normal' as const, itemLevel: 82, areaLevel: 80, stack: 1, gemLevel: 0, waystoneTier: 0, unidentifiedItemTier: 0, quality: 0, sockets: 0, identified: false };
  saveBaseRules([]);
  assert.match(previewDrop(previewRules(draft.rules), boots).rule.header, /^Hide/u);
  saveBaseRules([newBaseRule(1)]);
  assert.match(previewDrop(previewRules(draft.rules), boots).rule.header, /^Show/u);
});
