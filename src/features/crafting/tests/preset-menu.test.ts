import { findPresets, presetGroups } from '../preset-menu.ts';
import { craftData, craftPresets } from '../sim/index.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('preset search accepts cross-field words, recipe goals and base types', () => {
  const searchRecipes = (query: string) => findPresets(craftPresets, craftData.bases, query);
  assert.ok(searchRecipes('breach 40%').some(entry => entry.id === 'ring-40'));
  assert.ok(searchRecipes('ring neural catalyst').some(entry => entry.id === 'ring-40'));
  assert.ok(searchRecipes('Ruby Ring').some(entry => entry.id === 'ring-start'));
  assert.equal(searchRecipes('nothing-like-this').length, 0);
  const groups = presetGroups(searchRecipes(''), craftData.bases);
  assert.equal(groups.flatMap(group => group.list).length, craftPresets.length);
});
