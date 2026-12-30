import { alignLines, itemFacts, itemLines, itemUsage } from '../../../shared/catalog/item-card.ts';

import assert from 'node:assert/strict';
import test from 'node:test';

const item = {
  name: 'Core',
  label: 'Ядра душ',
  group: 'Материалы',
  rules: [],
  lines: [],
  enLines: [],
  en: { en: 'Core', kind: 'Soul Core', stats: ['Limited to: 1', 'Gloves: +40% of Armour'], hint: 'Place it.' },
  info: { ru: 'Ядро', kind: 'Ядро душ', stats: ['Перчатки: +40% брони'], hint: 'Вставьте.' },
} as unknown as Parameters<typeof itemFacts>[0];

test('the limit stands with the kind and does not shift the pairs', () => {
  assert.deepEqual(itemFacts(item).at(-1), { en: 'Limited to: 1', ru: 'Максимум: 1' });
  assert.deepEqual(itemLines(item, '').map(({ en, ru }) => [en, ru]), [['Gloves: +40% of Armour', 'Перчатки: +40% брони']]);
  assert.deepEqual(itemUsage(item), { en: 'Place it.', ru: 'Вставьте.' });
});

test('a line without translation gets its own row', () => {
  assert.deepEqual(
    alignLines(['Deals 5', 'Fires many', 'Lasts 2 seconds'], ['Наносит 5', 'Длится 2 секунды']),
    [{ en: 'Deals 5', ru: 'Наносит 5' }, { en: 'Fires many' }, { en: 'Lasts 2 seconds', ru: 'Длится 2 секунды' }]
  );
});
