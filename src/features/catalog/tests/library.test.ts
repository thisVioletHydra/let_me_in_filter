import { parseFilter } from '../../../filter/core/studio.ts';
import { useRuleLibrary } from '../../../shared/studio/use-rule-library.ts';
import { ref } from 'vue';

import assert from 'node:assert/strict';
import test from 'node:test';

await test('library defaults to Show but allows deliberate navigation to hidden rules', () => {
  const library = useRuleLibrary(ref(parseFilter('')));
  library.setDocument('Hide\nBaseType == "Divine Orb"\nShow # Market tier D | Quality\nBaseType == "Test"');
  assert.equal(library.selectedId.value, 2);
  assert.equal(library.visibleRules.value.length, 1);
  library.status.value = 'all';
  library.chooseCategory('pool:Quality');
  assert.equal(library.status.value, 'show');
  library.chooseCategory('static:Скрытие');
  assert.equal(library.status.value, 'hide');
  library.selectGroup('Рынок · D · Quality');
  assert.equal(library.status.value, 'show');
});
