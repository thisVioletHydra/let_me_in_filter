import { parseFilter } from '#filter/core/studio.ts';
import { statusTotals, usePriceTiers } from '../price-tiers.ts';
import { computed, ref } from 'vue';

import assert from 'node:assert/strict';
import test from 'node:test';

await test('class-specific Pinnacle Key colors do not count the same quote twice', () => {
  const draft = ref(parseFilter([
    'Show # Market tier SS | Fragments',
    'Class == "Pinnacle Keys"',
    'BaseType == "Ancient Crisis Fragment"',
    'Show # Market tier SS | Fragments',
    'BaseType == "Ancient Crisis Fragment" "Simulacrum"',
  ].join('\n')));
  const gallery = usePriceTiers({
    draft,
    libraryCategory: computed(() => 'tier:SS'),
    visibleRules: computed(() => draft.value.rules),
    query: ref(''),
  });
  const counts = () => statusTotals(draft.value.rules, (rule) => rule.enabled ? 'show' : 'off', true);
  assert.equal(gallery.tierItemCounts.value.get('SS'), 2);
  assert.equal(gallery.tierItems.value?.length, 2);
  assert.equal(gallery.tierItems.value?.find((item) => item.name === 'Ancient Crisis Fragment')?.rule.id, 1);
  assert.deepEqual(counts(), { all: 2, show: 2, hide: 0, off: 0 });
  draft.value.rules[0].enabled = false;
  assert.equal(gallery.tierItemCounts.value.get('SS'), 2);
  assert.equal(gallery.tierItems.value?.find((item) => item.name === 'Ancient Crisis Fragment')?.rule.id, 2);
  assert.deepEqual(counts(), { all: 2, show: 2, hide: 0, off: 0 });
});
