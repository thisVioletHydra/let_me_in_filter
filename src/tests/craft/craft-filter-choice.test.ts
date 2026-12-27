import { earnings } from '../../studio/crafting/earnings.ts';
import { defaultBases, filterBases, saveCraftBases, unpricedBases, withCraftBases } from '../../studio/rules/craft-bases.ts';
import { parseFilter, tags, writeFilter } from '../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const craftNames = (rules: ReturnType<typeof parseFilter>['rules']): string[] => [...new Set(rules
  .filter(rule => rule.enabled && /Magic bases|White craft bases/u.test(rule.header))
  .flatMap(rule => tags(rule, 'BaseType')))].sort();

test('the choice of craft bases is written into the filter and can be taken back', async () => {
  const draft = parseFilter(await fsPromises.readFile(new URL('../../filter/data/originFilter.filter', import.meta.url), 'utf8'));
  assert.deepEqual(craftNames(draft.rules), [...filterBases].sort());
  const shared = withCraftBases(draft, true);
  assert.deepEqual(craftNames(shared.rules), [...defaultBases].sort());
  assert.ok(!defaultBases.includes('Gemini Bow') && !defaultBases.includes('Dueling Wand'));

  saveCraftBases(['Attuned Wand', 'Siphoning Wand']);
  // The site starts from the published file, where the other bases are already commented out.
  const chosen = withCraftBases(parseFilter(writeFilter(shared)));
  assert.deepEqual(craftNames(chosen.rules), ['Attuned Wand', 'Siphoning Wand']);
  assert.equal(writeFilter(withCraftBases(chosen)), writeFilter(chosen));
  const other = (rules: typeof draft.rules) => rules.filter(rule => !/Magic bases|White craft bases/u.test(rule.header));
  assert.equal(writeFilter({ ...chosen, rules: other(chosen.rules) }), writeFilter({ ...draft, rules: other(draft.rules) }));


  saveCraftBases([]);
  assert.deepEqual(craftNames(withCraftBases(chosen).rules), []);
  saveCraftBases(filterBases);
  assert.deepEqual(craftNames(withCraftBases(parseFilter(writeFilter(chosen))).rules), [...filterBases].sort());
});

test('the list of earnings puts the best recipe first and covers every base of the filter', () => {
  assert.deepEqual(earnings.map(row => row.net), earnings.map(row => row.net).sort((a, b) => b - a));
  assert.equal(earnings[0].base, 'Siphoning Wand');
  for (const base of filterBases.filter(name => !unpricedBases.includes(name)))
    assert.ok(earnings.some(row => row.base === base), base);
});
