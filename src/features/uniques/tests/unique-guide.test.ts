import { chanceReference, chanceStatus } from '#features/chance/chance-evidence.ts';
import { recipes } from '#features/chance/chance-preset.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('catalog matches the audited snapshot by name and base without generic drop claims', async () => {
  const guides: Record<string, { source: string, mods: Record<string, string> }> = JSON.parse(
    await fsPromises.readFile(new URL('../../../shared/data/unique-guide.json', import.meta.url), 'utf8'),
  );
  const snapshot: { items: { name: string, base: string, category: string, mods: string[] }[] } = JSON.parse(
    await fsPromises.readFile(new URL('../../../shared/data/uniques.json', import.meta.url), 'utf8'),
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

test('chance evidence matches exact bases and distinguishes disputed targets', async () => {
  const audit = JSON.parse(await fsPromises.readFile(new URL('../../chance/data/chance-1.0.json', import.meta.url), 'utf8'));
  const pairs = Object.values(audit.groups).flat();
  assert.equal(pairs.length, 402);
  assert.equal(new Set(pairs).size, 402);
  assert.equal(chanceStatus('Lamellar Mail', 'The Fallen Formation'), 'blocked');
  assert.equal(chanceStatus('Heavy Belt', 'Headhunter'), 'listed');
  assert.equal(chanceStatus('Runemastered Heavy Belt', 'Headhunter'), 'unknown');
  assert.equal(chanceStatus('Silver Charm', 'The Fall of the Axe'), 'conflict');
  assert.equal(chanceStatus('Bloodstone Amulet', 'Yoke of Suffering'), 'negative');
  assert.equal(chanceStatus('Gargantuan Mana Flask', "Lavianga's Spirits"), 'conflict');
});


test('Ingenuity is boss restricted, not a chance target despite sharing Utility Belt', () => {
  assert.equal(chanceStatus('Utility Belt', 'Ingenuity'), 'restricted');
  assert.equal(chanceStatus('Heavy Belt', 'Ingenuity'), 'unknown');
  assert.ok(!recipes.find(recipe => recipe.base === 'Utility Belt')?.names.includes('Ingenuity'));
  const reference = chanceReference('Utility Belt', 'Ingenuity');
  assert.ok(reference);
  assert.ok(reference.links.some(link => link.url === 'https://poe2db.tw/us/Ingenuity'));
  assert.match(reference.noteEn, /cannot be obtained by chancing/u);
});
