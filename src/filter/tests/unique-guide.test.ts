import { chanceStatus, recipes } from '../../studio/chance-preset.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('catalog matches the audited snapshot by name and base without generic drop claims', async () => {
  const guides: Record<string, { source: string, mods: Record<string, string> }> = JSON.parse(
    await fsPromises.readFile(new URL('../../data/unique-guide.json', import.meta.url), 'utf8'),
  );
  const snapshot: { items: { name: string, base: string, category: string, mods: string[] }[] } = JSON.parse(
    await fsPromises.readFile(new URL('../../data/uniques.json', import.meta.url), 'utf8'),
  );

  for (const item of snapshot.items) {
    if (['Реликвии', 'Скрижали', 'Карты'].includes(item.category))
      continue;

    const key = item.name + ' ' + item.base;
    const guide = guides[key];
    assert.ok(guide, key);
    assert.doesNotMatch(guide.source, /Общий дроп|\[\[|\|/u);

    for (const mod of item.mods)
      assert.ok(guide.mods[mod], key + ' · ' + mod);
  }

  assert.equal(guides['The Fallen Formation Lamellar Mail'].source, '');
  assert.equal(chanceStatus('Utility Belt', 'Mageblood'), 'conflict');

  for (const { base, names } of recipes) {
    for (const name of names) {
      if (chanceStatus(base, name) === 'listed')
        assert.ok(snapshot.items.some(item => item.name === name && item.base === base), name);
    }
  }
});
