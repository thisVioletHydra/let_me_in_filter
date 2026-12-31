import { recipes, saveBases, selectedBases, topPrice, withChancePreset } from '../chance-preset.ts';
import { previewDrop } from '#shared/studio/drop-preview.ts';
import { parseFilter, writeFilter } from '#filter/core/studio.ts';
import { checkFilter } from '#filter/validation/validate.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

test('chance preset isolates normal bases and round trips through the published filter', async () => {
  const text = await fsPromises.readFile(new URL('../../../../pages-data/let_me_in.filter', import.meta.url), 'utf8');
  const draft = parseFilter(text);
  const all = recipes.map(({ base }) => base);
  assert.ok(selectedBases().includes('Heavy Belt'));
  assert.ok(selectedBases().includes('Utility Belt'));
  assert.deepEqual(selectedBases(), all.filter((base) => topPrice(base) >= 1));
  // Prices move between releases, so the preset only has to be stable, not equal to the published list.
  const preset = writeFilter(withChancePreset(draft));
  assert.equal(writeFilter(withChancePreset(parseFilter(preset))), preset);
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
  const selected = withChancePreset(parsed);

  assert.ok(!writeFilter(selected).includes('Hide # Loot Studio chance preset'));

  // Ordinary eligible bases picked in the chance UI all share the same red border.
  // Socket bonuses and minimum item levels remain separate higher-priority rules.
  const classes: Record<string, string> = {
    'Heavy Belt': 'Belts',
    'Utility Belt': 'Belts',
    'Silver Charm': 'Charms',
    'Tribal Mask': 'Helmets',
    'Leather Vest': 'Body Armours',
    'Gargantuan Mana Flask': 'Mana Flasks',
    'Commander Sword': 'Two Hand Swords',
    'Giant Maul': 'Two Hand Maces',
    'Intricate Crest Shield': 'Crest Shields',
    'Primed Quiver': 'Quivers',
    'Morning Star': 'One Hand Maces',
    'Bloodstone Amulet': 'Amulets',
    'Jade Amulet': 'Amulets',
    'Conqueror Plate': 'Body Armours',
    'Plumed Cap': 'Helmets',
    'Stellar Amulet': 'Amulets',
    'Gold Ring': 'Rings',
    'Sapphire Ring': 'Rings',
    'Attuned Wand': 'Wands',
    'Siphoning Wand': 'Wands',
  };

  for (const { base } of recipes) {
    const { rule } = previewDrop(selected.rules, {
      base,
      areaLevel: 81,
      itemClass: classes[base]!,
      rarity: 'Normal',
      itemLevel: 81,
      stack: 1,
      gemLevel: 0,
      waystoneTier: 0,
      quality: 0,
      sockets: 0,
      identified: true,
    });

    assert.ok(rule.header.startsWith('Show'), base);
    assert.ok(rule.lines.includes('SetBorderColor 249 53 97 255'), base);
    assert.ok(rule.lines.includes('SetBackgroundColor 0 0 0 244'), base);
  }
});
