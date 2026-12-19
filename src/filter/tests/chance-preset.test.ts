import { recipes, saveBases, selectedBases, withChancePreset } from '../../studio/chance-preset.ts';
import { previewDrop } from '../../studio/drop-preview.ts';
import { parseFilter, writeFilter } from '../core/studio.ts';
import { checkFilter } from '../validation/validate.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('chance preset isolates normal bases and round trips through the published filter', async () => {
  const text = await fsPromises.readFile(new URL('../../../pages-data/let_me_in.filter', import.meta.url), 'utf8');
  const draft = parseFilter(text);
  const all = recipes.map(({ base }) => base);
  assert.ok(selectedBases().includes('Heavy Belt'));
  assert.ok(!selectedBases().includes('Utility Belt'));
  assert.equal(writeFilter(withChancePreset(draft)) === writeFilter(draft), true);
  assert.ok(!all.includes('Lamellar Mail'));
  assert.ok(!text.includes('"Lamellar Mail"'));
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { setItem: storage.set.bind(storage) } });
  saveBases(['Attuned Wand']);
  assert.ok(storage.size);
  const output = writeFilter(withChancePreset(draft));
  const parsed = parseFilter(output);
  assert.equal(writeFilter(withChancePreset(parsed)), output);
  assert.deepEqual(checkFilter(output).filter(issue => issue.severity === 'error'), []);

  for (const base of ['Attuned Wand', 'Siphoning Wand']) {
    const { rule } = previewDrop(parsed.rules, {
      base,
      areaLevel: 81,
      itemClass: 'Wands',
      rarity: 'Normal',
      itemLevel: 81,
      stack: 1,
      gemLevel: 0,
      waystoneTier: 0,
      quality: 0,
      sockets: 0,
      identified: true,
    });
    assert.equal(rule.header.startsWith('Show'), base === 'Attuned Wand');
  }

  saveBases(all);
  assert.ok(!writeFilter(withChancePreset(parsed)).includes('Hide # Loot Studio chance preset'));
});
