import { farmRows } from '../../studio/guides/metrics.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

test('a strategy without a verdict is never shown as working', () => {
  const rows = farmRows([
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B', verdict: { value: 'works' } },
    { id: 'c', name: 'C', verdict: { value: 'typo' } },
  ]);
  assert.deepEqual(rows.map(({ id, verdict }) => [id, verdict]), [['b', 'works'], ['a', 'unchecked'], ['c', 'unchecked']]);
});
