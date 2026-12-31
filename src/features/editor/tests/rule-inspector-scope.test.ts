import type { Rule } from '#filter/core/studio.ts';

import { inspectorGroupTargets, inspectorScope } from '../rule-inspector-scope.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

function rule(id: number, header: string, lines: string[]): Rule {
  return { id, header, enabled: true, lines };
}

test('only an exact named item list can be split; partial and class conditions describe every match', () => {
  const both = rule(1, 'Show # Example', ['BaseType == "Divine Orb" "Exalted Orb"', 'AreaLevel >= 60']);
  const single = rule(2, 'Show # Example', ['BaseType == "Orb of Augmentation"']);
  const family = rule(3, 'Show # Example', ['BaseType "Catalyst"']);
  const broad = rule(4, 'Show # Example', ['Class == "Waystones"']);
  assert.equal(inspectorScope(both, 'Divine Orb').canSplit, true);
  assert.equal(inspectorScope(both, 'Chaos Orb').canSplit, false);
  assert.match(inspectorScope(both, 'Divine Orb').description, /Названий в правиле: 2/u);
  assert.equal(inspectorScope(single, 'Orb of Augmentation').canSplit, false);
  assert.match(inspectorScope(single, 'Orb of Augmentation').description, /Orb of Augmentation/u);

  for (const example of [family, broad]) {
    assert.equal(inspectorScope(example, 'Catalyst').canSplit, false);
    assert.match(inspectorScope(example, 'Catalyst').description, /Точное число заранее неизвестно/u);
  }
});

test('group copy count mirrors the selected-rule action, excluding the selection and other pools', () => {
  const selected = rule(1, 'Show # Market tier A | Currency', ['BaseType == "Divine Orb"']);
  const same = rule(2, 'Show # Market tier A | Currency', ['BaseType == "Exalted Orb"']);
  const otherTier = rule(3, 'Show # Market tier B | Currency', ['BaseType == "Chaos Orb"']);
  const otherPool = rule(4, 'Show # Market tier A | Waystones', ['BaseType == "Waystone"']);
  assert.equal(inspectorGroupTargets(selected, [selected, same, otherTier, otherPool]), 1);
  assert.equal(inspectorGroupTargets(selected, [selected]), 0);
  assert.equal(inspectorGroupTargets(undefined, [same]), 0);
});
