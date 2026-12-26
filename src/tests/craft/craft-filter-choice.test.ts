import { earnings } from '../../studio/crafting/earnings.ts';
import { filterBases, saveCraftBases, withCraftBases } from '../../studio/rules/craft-bases.ts';
import { parseFilter, tags, writeFilter } from '../../filter/core/studio.ts';

import assert from 'node:assert/strict';
import fsPromises from 'node:fs/promises';
import test from 'node:test';

const craftNames = (rules: ReturnType<typeof parseFilter>['rules']): string[] => [...new Set(rules
  .filter(rule => /Magic bases|White craft bases/u.test(rule.header))
  .flatMap(rule => tags(rule, 'BaseType')))].sort();

test('a visitor keeps only the chosen craft bases, and everything else stays as published', async () => {
  const draft = parseFilter(await fsPromises.readFile(new URL('../../filter/data/originFilter.filter', import.meta.url), 'utf8'));
  assert.deepEqual(craftNames(draft.rules), [...filterBases].sort());

  saveCraftBases(['Attuned Wand', 'Siphoning Wand']);
  const chosen = withCraftBases(draft);
  assert.deepEqual(craftNames(chosen.rules), ['Attuned Wand', 'Siphoning Wand']);
  assert.equal(writeFilter(withCraftBases(chosen)), writeFilter(chosen));
  const other = (rules: typeof draft.rules) => rules.filter(rule => !/Magic bases|White craft bases/u.test(rule.header));
  assert.deepEqual(other(chosen.rules), other(draft.rules));

  saveCraftBases([]);
  assert.deepEqual(withCraftBases(draft).rules, other(draft.rules));

  saveCraftBases(filterBases);
  assert.equal(withCraftBases(draft), draft);
});

test('the list of earnings puts the best recipe first and covers every base of the filter', () => {
  assert.deepEqual(earnings.map(row => row.net), earnings.map(row => row.net).sort((a, b) => b - a));
  assert.equal(earnings[0].base, 'Siphoning Wand');
  for (const base of filterBases)
    assert.ok(earnings.some(row => row.base === base), base);
});
